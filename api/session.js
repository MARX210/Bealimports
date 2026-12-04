// GET /api/session → quem está logado · DELETE /api/session → sair
import { handler, currentUser, clearSession, send } from './_lib.js';

export default handler(['GET', 'DELETE'], async (req, res) => {
  if (req.method === 'DELETE') { clearSession(res); return send(res, 200, { ok: true }); }
  const u = await currentUser(req);
  send(res, 200, u ? { email: u.email } : { email: null });
});
