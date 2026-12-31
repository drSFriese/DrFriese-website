const reply = (status, error, fieldErrors = {}) => Response.json({ error, fieldErrors }, { status, headers: { 'Cache-Control': 'no-store' } });
export async function handleContact(request, env = {}, deps = {}) {
  const configured = () => {
    try {
      const url = new URL(env.CONTACT_GOOGLE_SCRIPT_URL);
      return url.protocol === 'https:' && url.hostname === 'script.google.com' &&
        /^\/macros\/s\/[^/]+\/exec$/.test(url.pathname) &&
        !url.search && typeof env.CONTACT_SHARED_SECRET === 'string' && env.CONTACT_SHARED_SECRET.length >= 32;
    } catch { return false; }
  };
  if (request.method === 'GET') return Response.json({ ready: configured() }, { headers: { 'Cache-Control': 'no-store' } });
  if (request.method !== 'POST') return reply(405, 'Please use the contact form.');
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(request.url).origin) return reply(403, 'Please submit the form from this website.');
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) return reply(415, 'Please use the contact form.');
  let data;
  try {
    const raw = await request.text();
    if (raw.length > 16000) return reply(413, 'Your message is too long.');
    data = JSON.parse(raw);
  } catch { return reply(400, 'Please complete the form and try again.'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return reply(400, 'Please complete the form.');
  if(data.privacyAcknowledged!=='on')return reply(400,'Please confirm the privacy notice.');
  if (data.website) return reply(400, 'We could not process this enquiry.');
  const clean = {};
  const errors = {};
  for (const [key, max] of Object.entries({ name: 120, email: 254, organisation: 160, message: 6000 })) {
    clean[key] = typeof data[key] === 'string' ? data[key].trim() : '';
    if ((key !== 'organisation' && !clean[key]) || clean[key].length > max) errors[key] = 'Please complete this field within the stated limit.';
  }
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(clean.email) || /[\r\n]/.test(clean.email)) errors.email = 'Enter a valid email address.';
  if (/[\r\n]/.test(clean.name)) errors.name = 'Please enter your name on one line.';
  const subjects = ['Software enquiry', 'Workshop enquiry', 'Keynote or speaking enquiry', 'Other'];
  clean.subject = data.subject;
  if (!subjects.includes(clean.subject)) errors.subject = 'Please select a subject.';
  if (Object.keys(errors).length) return reply(400, 'Please review the highlighted fields.', errors);
  if (!configured()) return reply(503, 'Please email contact@qualidialog.com directly while the form is being connected.');
  try {
    // Only Cloudflare's trusted client IP is used for the relay's rate limit.
    const ip = request.headers.get('CF-Connecting-IP');
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.CONTACT_SHARED_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode((ip || 'unknown') + ':' + new Date().toISOString().slice(0, 10)));
    const clientKey = Array.from(new Uint8Array(signature), b => b.toString(16).padStart(2, '0')).join('');
    const result = await (deps.fetch ?? fetch)(env.CONTACT_GOOGLE_SCRIPT_URL, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...clean, secret: env.CONTACT_SHARED_SECRET, clientKey, submissionId: crypto.randomUUID() }),
      redirect: 'follow', signal: AbortSignal.timeout(25000),
    });
    const payload = result.ok ? await result.json() : null;
    if (payload?.ok === true) return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
    if (payload?.code === 'RATE_LIMITED') return reply(429, 'Too many enquiries have been submitted. Please try later or email contact@qualidialog.com.');
  } catch { /* Do not log message content or credentials. */ }
  return reply(502, 'We could not confirm delivery. Please email contact@qualidialog.com. Your text has been kept in the form.');
}


export default { async fetch(request,env) {
 if(new URL(request.url).pathname==='/api/contact')return handleContact(request,env);
 return env.ASSETS.fetch(request);
}};
