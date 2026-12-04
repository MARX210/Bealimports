// POST /api/login {email, pass, remember} — 5 erros seguidos bloqueiam o IP por 15 minutos.
import { handler, body, q, check, createSession, send, fail, str } from './_lib.js';

export default handler(['POST'], async (req, res) => {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'local').split(',')[0].trim();
  const [att] = await q('SELECT fails, last_at FROM login_attempts WHERE ip=$1', [ip]);
  if (att && att.fails >= 5 && Date.now() - new Date(att.last_at) < 15 * 60e3)
  { console.warn(`[seguranca] login bloqueado por excesso de tentativas · ip=${ip}`);
    return fail(res, 429, 'Muitas tentativas. Espere 15 minutos e tente de novo.'); }

  const b = await body(req);
  const email = str(b.email, 120).toLowerCase();
  const [u] = await q('SELECT * FROM users WHERE email=$1', [email]);
  const ok = u && await check(String(b.pass || ''), u.pass_hash);
  if (!ok) {
    await q(`INSERT INTO login_attempts(ip, fails, last_at) VALUES ($1,1,now())
             ON CONFLICT (ip) DO UPDATE SET fails = CASE WHEN now()-login_attempts.last_at > interval '15 minutes' THEN 1 ELSE login_attempts.fails+1 END, last_at=now()`, [ip]);
    await q('INSERT INTO login_log(email, ip, ok) VALUES ($1,$2,false)', [email.slice(0, 120), ip.slice(0, 60)]);
    await q("DELETE FROM login_log WHERE at < now() - interval '30 days'");
    console.warn(`[seguranca] login falhou · email=${email.slice(0, 60)} · ip=${ip}`);
    await new Promise(r => setTimeout(r, 500));
    return fail(res, 401, 'E-mail ou senha incorretos.');
  }
  await q('DELETE FROM login_attempts WHERE ip=$1', [ip]);
  await createSession(res, u, !!b.remember);
  send(res, 200, { email: u.email });
});
