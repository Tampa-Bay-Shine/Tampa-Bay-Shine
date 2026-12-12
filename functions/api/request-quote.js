const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }
});
const clean = (value, max = 200) => typeof value === "string"
  ? value.trim().replace(/[\u0000-\u001f\u007f]/g, " ").slice(0, max)
  : "";
const emailValid = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
const services = new Set(["Standard House Cleaning","Deep Cleaning","Move-In / Move-Out Cleaning","Airbnb / Vacation Rental Turnover","Office / Commercial Cleaning","Window Cleaning","Floor Cleaning / Floor Care","Other Cleaning Service"]);
const frequencies = new Set(["One-time","Weekly","Biweekly","Monthly","2 days per week","3 days per week","4 days per week","5 days per week","6 days per week","Daily / 7 days per week","Not sure yet"]);
const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const expectedOrigin = "https://tampabayshine.com";
export async function onRequestPost({ request, env }) {
  if (!env.RESEND_API_KEY || !env.TURNSTILE_SECRET_KEY) return json({ error: "Quote submissions are temporarily unavailable." }, 503);
  const origin = request.headers.get("Origin");
  if (origin && origin !== expectedOrigin && origin !== "https://www.tampabayshine.com") return json({ error: "Invalid request origin." }, 403);
  const ct = request.headers.get("Content-Type") || "";
  if (!ct.toLowerCase().includes("application/json")) return json({ error: "Expected JSON." }, 415);
  if (Number(request.headers.get("Content-Length") || 0) > 12000) return json({error:"Request too large."},413);
  let b;
  try { b = await request.json(); } catch { return json({ error: "Invalid request." }, 400); }
  if (!b || typeof b !== "object" || Array.isArray(b)) return json({error:"Invalid request."},400);
  // Do not disclose that this is the honeypot.
  if (clean(b.website)) return json({ ok: true });
  const d = {
    name: clean(b.name, 120), email: clean(b.email, 254), phone: clean(b.phone, 35),
    zip: clean(b.zip, 5), street_address: clean(b.street_address, 180), unit: clean(b.unit, 60), city: clean(b.city, 100), service: clean(b.service, 80),
    frequency: clean(b.frequency, 40), property_type: clean(b.property_type, 80),
    start_date: clean(b.start_date, 20), details: clean(b.details, 2000),
    contact_method: clean(b.contact_method, 30)
  };
  if (!d.name || !emailValid(d.email) || !/^[0-9()+.\- ]{7,35}$/.test(d.phone) ||
    !/^[0-9]{5}$/.test(d.zip) || !services.has(d.service) || !frequencies.has(d.frequency) ||
    !["Email","Phone call"].includes(d.contact_method) || b.consent !== true)
    return json({error:"Please complete all required fields accurately."},400);
  if (d.start_date && !/^\d{4}-\d{2}-\d{2}$/.test(d.start_date)) return json({error:"Invalid date."},400);
  const token = clean(b.turnstileToken, 2048);
  if (!token) return json({error:"Please complete spam verification."},400);
  let verify;
  try {
    const payload = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response:token, remoteip:request.headers.get("CF-Connecting-IP") || "" });
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method:"POST", body:payload });
    verify = await r.json();
  } catch { return json({error:"Could not verify request. Please try again."},503); }
  if (!verify?.success) return json({error:"Spam verification failed. Please try again."},403);
  if (verify.hostname && !["tampabayshine.com","www.tampabayshine.com"].includes(verify.hostname))
    return json({error:"Verification hostname mismatch."},403);

  const source = b.source && typeof b.source === "object" ? b.source : {};
  const attribution = Object.fromEntries(["utm_source","utm_medium","utm_campaign","utm_content"].map(k => [k,clean(source[k],100)]));
  const fields = [
    ["Name",d.name],["Email",d.email],["Phone",d.phone],["Preferred contact",d.contact_method],
    ["ZIP code",d.zip],["Property street address",d.street_address || "Not provided"],
    ["Suite / unit",d.unit || "Not provided"],["Property city",d.city || "Not provided"],
    ["Service",d.service],["Frequency",d.frequency],
    ["Property type",d.property_type || "Not provided"],
    ["Preferred start",d.start_date || "Not provided"],
    ["Details",d.details || "Not provided"],
    ["UTM source",attribution.utm_source || "Direct / not supplied"],
    ["UTM medium",attribution.utm_medium || "Not supplied"],
    ["UTM campaign",attribution.utm_campaign || "Not supplied"],
    ["UTM content",attribution.utm_content || "Not supplied"]
  ];
  const body = `<div style="font-family:Arial,sans-serif;max-width:650px;color:#13283a"><h1 style="color:#176f9e">New Tampa Bay Shine Quote Lead</h1><p>A visitor requested a cleaning quote through the website.</p><table cellspacing="0" cellpadding="9" style="border-collapse:collapse;width:100%">${
    fields.map(([k,v])=>`<tr><th align="left" style="width:35%;border-bottom:1px solid #ddd">${escapeHtml(k)}</th><td style="border-bottom:1px solid #ddd;white-space:pre-wrap">${escapeHtml(v)}</td></tr>`).join("")
  }</table><p><a href="https://tampabayshine.com/request-quote/">Quote page</a></p></div>`;
  const sender = "Tampa Bay Shine Quotes <seo@updates.tampabayshine.com>";
  let send;
  try {
    send = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type":"application/json", Accept:"application/json" },
      body: JSON.stringify({
        from:sender, to:["sales@tampabayshine.com"], reply_to:d.email,
        subject:`New cleaning quote: ${d.service} — ${d.zip}`,
        html:body, text:fields.map(([k,v])=>`${k}: ${v}`).join("\n")
      })
    });
  } catch { return json({error:"Could not deliver your request. Please try again."},502); }
  if (!send.ok) {
    // Do not log personal lead information or API credentials.
    console.error("Resend quote lead delivery failed", send.status);
    return json({error:"Could not deliver your request. Please try again."},502);
  }
  return json({ok:true});
}
export function onRequestGet() { return json({error:"Method not allowed"},405); }
