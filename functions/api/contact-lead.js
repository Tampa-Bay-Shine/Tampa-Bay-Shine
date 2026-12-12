/* Cloudflare Pages Function: first-party contact and booking-assistance leads.
   Uses the same existing Resend and Turnstile environment bindings as /api/request-quote.
   Never reads BookingKoala customer records or iframe fields. */
const response = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: {
  'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff'
}});
const clean = (v, max = 200) => typeof v === 'string' ? v.trim().replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, max) : '';
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const emailOk = s => !s || (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 254);
const phoneOk = s => !s || /^[0-9()+.\- ]{7,35}$/.test(s);
const baseHosts = new Set(['tampabayshine.com', 'www.tampabayshine.com']);
export async function onRequestPost({request, env}) {
  if (!env.RESEND_API_KEY || !env.TURNSTILE_SECRET_KEY) return response({error:'Contact submissions are temporarily unavailable.'}, 503);
  const origin = request.headers.get('Origin');
  if (origin) { let host; try {const u=new URL(origin);host=u.protocol==='https:'?u.hostname:'';}catch {host='';}
    if (!baseHosts.has(host)) return response({error:'Invalid request origin.'},403);
  }
  if (!(request.headers.get('Content-Type')||'').toLowerCase().includes('application/json')) return response({error:'Expected JSON.'},415);
  if (Number(request.headers.get('Content-Length')||0)>12000) return response({error:'Request too large.'},413);
  let b; try {b=await request.json();}catch {return response({error:'Invalid request.'},400);}
  if (!b || typeof b!=='object' || Array.isArray(b)) return response({error:'Invalid request.'},400);
  if (clean(b.website)) return response({ok:true}); // Honeypot
  const d={
    type:clean(b.type,32), name:clean(b.name,120), email:clean(b.email,254), phone:clean(b.phone,35),
    customer_type:clean(b.customer_type,28), reason:clean(b.reason,70), message:clean(b.message,2000),
    service:clean(b.service,90), page:clean(b.page,120)
  };
  if (!['contact','booking_assistance'].includes(d.type) || !d.name || (!d.email&&!d.phone) ||
      !emailOk(d.email) || !phoneOk(d.phone) || d.message.length<5 || b.consent!==true ||
      !['New customer','Existing customer','Not sure'].includes(d.customer_type) ||
      !['General question','Booking assistance','Schedule or appointment','Commercial inquiry','Other'].includes(d.reason))
    return response({error:'Please complete the required contact information and message.'},400);
  if (d.type==='contact' && d.page!=='/contact-us/') return response({error:'Invalid contact source.'},400);
  if (d.type==='booking_assistance' && d.page!=='/book/') return response({error:'Invalid booking source.'},400);
  const token=clean(b.turnstileToken,2048);
  if (!token) return response({error:'Please complete spam verification.'},400);
  let verification;
  try {
    const payload=new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:token,remoteip:request.headers.get('CF-Connecting-IP')||''});
    const r=await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:payload});
    verification=await r.json();
  } catch {return response({error:'Could not verify your request. Please try again.'},503);}
  if (!verification?.success || (verification.hostname&&!baseHosts.has(verification.hostname)))
    return response({error:'Spam verification failed. Please try again.'},403);
  const source=b.source&&typeof b.source==='object'&&!Array.isArray(b.source)?b.source:{};
  const attr=Object.fromEntries(['utm_source','utm_medium','utm_campaign','utm_content','first_utm_source','first_utm_medium','first_utm_campaign','first_utm_content'].map(k=>[k,clean(source[k],110)]));
  const entries=[
    ['Lead type',d.type==='contact'?'Website contact request':'Booking assistance request'],
    ['Customer status',d.customer_type],['Name',d.name],['Email',d.email||'Not supplied'],
    ['Phone',d.phone||'Not supplied'],['Reason',d.reason],['Service selection',d.service||'Not selected'],
    ['Message',d.message],['Page',d.page],
    ['UTM source',attr.utm_source||'Not supplied'],['UTM medium',attr.utm_medium||'Not supplied'],
    ['UTM campaign',attr.utm_campaign||'Not supplied'],['UTM content',attr.utm_content||'Not supplied'],
    ['Original UTM source',attr.first_utm_source||'Not supplied'],
    ['Original UTM medium',attr.first_utm_medium||'Not supplied'],
    ['Original UTM campaign',attr.first_utm_campaign||'Not supplied'],
    ['Original UTM content',attr.first_utm_content||'Not supplied']
  ];
  const heading=d.type==='contact'?'New Website Contact Message':'Booking Assistance Lead';
  const html=`<div style="font:15px/1.5 Arial,sans-serif;max-width:680px;color:#14283c"><h1 style="color:#0f0889">Tampa Bay Shine — ${heading}</h1><p>This message was sent directly through the Tampa Bay Shine website. Existing-customer messages are accepted.</p><table style="border-collapse:collapse;width:100%">${entries.map(([k,v])=>`<tr><th align="left" style="padding:9px;border-bottom:1px solid #ddd;width:36%">${esc(k)}</th><td style="padding:9px;border-bottom:1px solid #ddd;white-space:pre-wrap">${esc(v)}</td></tr>`).join('')}</table></div>`;
  const payload={from:'Tampa Bay Shine Support <seo@updates.tampabayshine.com>',to:['sales@tampabayshine.com'],
    subject:`${d.type==='contact'?'Website message':'Booking help'}: ${d.reason} — ${d.name}`,
    html,text:entries.map(([k,v])=>`${k}: ${v}`).join('\n')};
  if (d.email) payload.reply_to=d.email;
  let result;
  try {result=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload)});}
  catch {return response({error:'Your message could not be sent. Please try again or call us.'},502);}
  if (!result.ok) {console.error('Contact lead Resend API rejected request',result.status);return response({error:'Email provider rejected the request. Please call us or try again.'},502);}
  let receipt={};
  try {receipt=await result.json();} catch {console.error('Contact lead Resend API returned an unreadable receipt');return response({error:'Email provider did not confirm acceptance. Please call us.'},502);}
  if (!receipt || typeof receipt.id!=='string' || !receipt.id) {
    console.error('Contact lead Resend API did not return a message ID');
    return response({error:'Email provider did not provide a confirmation ID. Please call us.'},502);
  }
  console.log('Contact lead accepted by Resend; message ID:',receipt.id);
  return response({ok:true,emailId:receipt.id});
}
export function onRequestGet() {return response({error:'Method not allowed'},405);}
