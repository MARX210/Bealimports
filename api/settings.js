// Configurações da loja e da conta.
// GET  → loja + e-mail do dono
// PUT  {store}                                → salva contatos/parcelamento
// POST {email, newPass, currentPass}          → troca login/senha (pede a senha atual)
import { adminHandler, body, q, send, fail, str, int, check, hash, createSession, bad } from './_lib.js';

const locked = () => process.env.LOCK_ACCOUNT === 'true';

export default adminHandler(['GET', 'PUT', 'POST'], async (req, res, user) => {
  if (req.method === 'GET') {
    const [s] = await q("SELECT value FROM settings WHERE key='store'");
    const [sec] = await q("SELECT count(*)::int AS fails, max(at) AS last FROM login_log WHERE NOT ok AND at > now() - interval '24 hours'");
    return send(res, 200, { store: s?.value || {}, email: user.email, accountLocked: locked(), security: sec });
  }
  const b = await body(req);
  if (req.method === 'PUT') {
    const s = b.store || {};
    const store = {
      card: int(s.card, 1, 48), bol: int(s.bol, 1, 72), bolNote: str(s.bolNote, 160),
      instagram: str(s.instagram, 40).replace(/^@/, ''),
      stores: (Array.isArray(s.stores) ? s.stores : []).slice(0, 4).map(x => ({
        name: str(x.name, 40), sub: str(x.sub, 40), addr: str(x.addr, 120),
        wa: str(x.wa, 20).replace(/\D/g, ''), img: /^(\/[\w.-]+|https:\/\/\S+)$/.test(x.img || '') ? x.img : ''
      }))
    };
    if (store.stores.some(x => x.wa.length < 10)) throw bad('Confira o WhatsApp: use DDD + número.');
    await q("INSERT INTO settings(key,value) VALUES ('store',$1) ON CONFLICT (key) DO UPDATE SET value=$1", [JSON.stringify(store)]);
    return send(res, 200, { store });
  }
  // POST: conta (bloqueado durante o período de teste: LOCK_ACCOUNT=true na Vercel)
  if (locked()) return fail(res, 403, 'A troca de e-mail e senha está desativada durante o teste.');
  const [u] = await q('SELECT * FROM users WHERE id=$1', [user.id]);
  if (!await check(String(b.currentPass || ''), u.pass_hash)) return fail(res, 403, 'Senha atual incorreta.');
  const email = str(b.email, 120).toLowerCase() || u.email;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw bad('E-mail inválido.');
  const np = String(b.newPass || '');
  if (np && np.length < 8) throw bad('A nova senha precisa de 8 caracteres ou mais.');
  const [r] = await q(`UPDATE users SET email=$1, pass_hash=coalesce($2,pass_hash), token_version = token_version + (CASE WHEN $2::text IS NULL THEN 0 ELSE 1 END)
                       WHERE id=$3 RETURNING *`, [email, np ? await hash(np) : null, u.id]);
  await createSession(res, r, true);
  send(res, 200, { email: r.email });
});
