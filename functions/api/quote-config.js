const json = (x,status=200)=>new Response(JSON.stringify(x),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
export function onRequestGet({env}) {
  if (!env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY || !env.RESEND_API_KEY) return json({error:"Form is not configured"},503);
  return json({siteKey:env.TURNSTILE_SITE_KEY});
}
