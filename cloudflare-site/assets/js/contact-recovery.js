/* Customer-initiated leads. Never inspect BookingKoala iframe document or fields. */
(()=>{'use strict';
const q=new URLSearchParams(location.search);
const KEYS=['utm_source','utm_medium','utm_campaign','utm_content'];
const emit=(name,values={})=>{if(typeof window.gtag==='function')window.gtag('event',name,{...values,send_to:'G-XK4CTL9KWM'});};
function source(){const data={};for(const k of KEYS){data[k]=q.get(k)||'';data['first_'+k]='';}
 try{const first=JSON.parse(sessionStorage.getItem('tbs_first_utm')||'{}');for(const k of KEYS)data['first_'+k]=first[k]||q.get(k)||'';}catch{}return data;}
function getService(){const map={'standard':'Standard Cleaning','deep':'Deep Cleaning','move-out':'Move-Out Cleaning','deep-moving':'Deep Move-In / Move-Out Cleaning'};return map[q.get('cleaning')]||'';}
const forms=document.querySelectorAll('[data-tbs-lead-form]');
if(!forms.length)return;
let siteKey=null;
async function setup(){try{const r=await fetch('/api/quote-config',{cache:'no-store'});if(!r.ok)throw Error('Unavailable');const cfg=await r.json();if(!cfg.siteKey)throw Error('Missing site key');siteKey=cfg.siteKey;for(let i=0;i<80&&!window.turnstile;i++)await new Promise(resolve=>setTimeout(resolve,100));if(!window.turnstile)throw Error('Turnstile unavailable');for(const form of forms){const target=form.querySelector('[data-tbs-turnstile]');if(!target)continue;form._tbsWidget=window.turnstile.render(target,{sitekey:siteKey,theme:'auto'});}}
catch(e){for(const form of forms){const b=form.querySelector('[type=submit]'),s=form.querySelector('[data-tbs-status]');if(b)b.disabled=true;if(s){s.textContent='The online form is temporarily unavailable. Please call 727-351-1779 or email sales@tampabayshine.com.';s.dataset.state='error';}}}}
for(const form of forms){const sel=form.querySelector('[name=service]');if(sel){sel.value=getService();}
form.addEventListener('submit',async e=>{e.preventDefault();if(!form.reportValidity())return;const status=form.querySelector('[data-tbs-status]'),btn=form.querySelector('[type=submit]');status.textContent='';status.dataset.state='';if(!(form.elements.email.value.trim()||form.elements.phone.value.trim())){status.textContent='Please enter an email address or phone number so we can reply.';status.dataset.state='error';form.elements.email.focus();return;}
if(form._tbsWidget===undefined){status.textContent='Verification is still loading. Please try again.';return;}
const token=window.turnstile.getResponse(form._tbsWidget);if(!token){status.textContent='Please complete the spam verification.';status.dataset.state='error';return;}
const payload=Object.fromEntries(new FormData(form).entries());payload.consent=form.elements.consent.checked;payload.type=form.dataset.tbsLeadForm;payload.page=location.pathname;payload.turnstileToken=token;payload.source=source();btn.disabled=true;const old=btn.textContent;btn.textContent='Sending…';
try{const r=await fetch('/api/contact-lead',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const result=await r.json().catch(()=>({}));if(!r.ok || !result.ok)throw Error(result.error||'The server could not confirm your request. Please call us or try again.');status.textContent='Your request was accepted for email delivery. We will follow up using the contact details you provided.'+(result.emailId?' Reference: '+result.emailId:'');status.dataset.state='success';const type=payload.type==='contact'?'contact_form_submit':'booking_help_submit';emit(type,{customer_type:payload.customer_type||'Not sure',inquiry_reason:payload.reason||''});form.reset();if(sel)sel.value=getService();window.turnstile.reset(form._tbsWidget);}catch(err){status.textContent=err.message||'Please try again.';status.dataset.state='error';window.turnstile.reset(form._tbsWidget);}finally{btn.disabled=false;btn.textContent=old;}
});}
setup();
const dialog=document.getElementById('tbs-book-assist-dialog');if(!dialog)return;
const openButtons=document.querySelectorAll('[data-tbs-open-assist]');
const close=()=>{if(dialog.open)dialog.close();};
function open(reason){if(dialog.open)return;dialog.showModal();emit('booking_help_open',{trigger:reason});const first=dialog.querySelector('input[name=name]');if(first)first.focus();try{sessionStorage.setItem('tbs_booking_prompt_shown','1');}catch{}}
openButtons.forEach(b=>b.addEventListener('click',()=>open('manual')));
dialog.querySelectorAll('[data-tbs-close-assist]').forEach(b=>b.addEventListener('click',close));
dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
// Desktop-only: detects movement INTO our own header/top edge as well as
// mouse leaving the viewport. Mouse events inside BookingKoala's iframe do
// not bubble to this page, so the previous mouseout-only handler missed exits.
// A prompt only opens once per tab/session and never interrupts an open dialog.
const desktop=matchMedia('(hover:hover) and (pointer:fine)').matches;
const started=Date.now();let asked=false;
function maybeExit(trigger){
 if(asked || Date.now()-started<25000 || dialog.open || document.visibilityState!=='visible')return;
 let already=false;try{already=sessionStorage.getItem('tbs_booking_prompt_shown')==='1';}catch{}
 if(already)return;
 asked=true;open(trigger);
}
if(desktop){
 document.addEventListener('mouseout',e=>{
   if(!e.relatedTarget && e.clientY>=0 && e.clientY<=20)maybeExit('exit_intent');
 },{passive:true});
 // Moving from the iframe to the address bar crosses our own header.
 const header=document.querySelector('.booking-checkout-header');
 if(header)header.addEventListener('pointerenter',()=>maybeExit('header_exit_intent'),{passive:true});
 document.addEventListener('pointermove',e=>{
   if(e.pointerType!=='mouse' || e.clientY>14)return;
   maybeExit('top_edge_exit_intent');
 },{passive:true});
}
})();
