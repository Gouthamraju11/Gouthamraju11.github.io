const {z} = require('zod');
const line = max => z.string().trim().min(1).max(max).regex(/^[^\r\n\x00-\x1f]+$/);
const schema = z.object({
  name: line(100),
  email: z.string().trim().email().max(254),
  subject: line(150),
  message: z.string().trim().min(1).max(5000),
  website: z.literal('').optional()
}).strict();

// Per-instance burst protection. Vercel's firewall can enforce a global limit.
const clients = new Map();
module.exports = async function send(req,res) {
  res.setHeader('Cache-Control','no-store');
  const fail = status => res.status(status).json({success:false});
  const origin = 'https://gouthamraju11.github.io';
  if (req.headers.origin !== origin) return fail(403);
  res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Access-Control-Allow-Headers','Content-Type');
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(405);
  if (req.url.split('?')[1]) return fail(400);
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return fail(415);
  if (Number(req.headers['content-length']) > 40000) return fail(413);
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return fail(400);
  const {name,email,subject,message} = parsed.data;
  const {RESEND_API_KEY,CONTACT_FROM,CONTACT_TO} = process.env;
  if (!RESEND_API_KEY || !CONTACT_FROM || !CONTACT_TO) return fail(503);
  const ip = req.headers['x-real-ip'] || req.socket.remoteAddress;
  const now = Date.now();
  for (const [key,item] of clients) if(item.until <= now) clients.delete(key);
  const limit = clients.get(ip) || {count:0,until:now+60000};
  if (++limit.count > 3 || clients.size >= 10000) return fail(429);
  clients.set(ip,limit);
  try {
    const result = await fetch('https://api.resend.com/emails',{
      method:'POST',
      headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({from:CONTACT_FROM,to:[CONTACT_TO],reply_to:email,
        subject:'[Portfolio] '+subject,text:name+' <'+email+'>\n\n'+message}),
      signal:AbortSignal.timeout(9000)
    });
    if (!result.ok || !(await result.json()).id) return fail(502);
    return res.status(200).json({success:true});
  } catch { return fail(502); }
};
