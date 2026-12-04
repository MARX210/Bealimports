// Faixas de aviso do topo do site: GET · POST · PUT ?id= · DELETE ?id=
import { adminHandler, body, query, q, send, fail, str, int, bad } from './_lib.js';

export default adminHandler(['GET', 'POST', 'PUT', 'DELETE'], async (req, res) => {
  if (req.method === 'GET') return send(res, 200, await q('SELECT id,title,active FROM banners ORDER BY position, id'));
  if (req.method === 'DELETE') { await q('DELETE FROM banners WHERE id=$1', [int(query(req).id, 1, 2e9)]); return send(res, 200, { ok: true }); }
  const b = await body(req);
  if (req.method === 'POST') {
    const title = str(b.title, 80) || 'Nova promoção';
    const [r] = await q('INSERT INTO banners(title,active,position) VALUES ($1,$2,(SELECT coalesce(min(position),0)-1 FROM banners)) RETURNING id,title,active', [title, b.active !== false]);
    return send(res, 201, r);
  }
  const id = int(query(req).id, 1, 2e9);
  const title = str(b.title, 80);
  if ('title' in b && !title) throw bad('A faixa precisa de um texto.');
  const [r] = await q('UPDATE banners SET title=coalesce(nullif($1,\'\'),title), active=coalesce($2,active) WHERE id=$3 RETURNING id,title,active',
    [title, 'active' in b ? !!b.active : null, id]);
  r ? send(res, 200, r) : fail(res, 404, 'Faixa não encontrada.');
});
