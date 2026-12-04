// Categorias: GET lista · POST cria · PUT ?id= renomeia/muda tipo · DELETE ?id= (só se estiver vazia)
import { adminHandler, body, query, q, send, fail, str, int, bad } from './_lib.js';

const TYPES = ['aparelho', 'acessorio'];
export default adminHandler(['GET', 'POST', 'PUT', 'DELETE'], async (req, res) => {
  if (req.method === 'GET') return send(res, 200, await q('SELECT id, name, type, icon FROM categories ORDER BY position, id'));
  if (req.method === 'DELETE') {
    const id = int(query(req).id, 1, 2e9);
    const [{ n }] = await q('SELECT count(*)::int n FROM products WHERE category_id=$1', [id]);
    if (n) return fail(res, 409, `Mova ou exclua os ${n} produtos dessa categoria antes.`);
    await q('DELETE FROM categories WHERE id=$1', [id]);
    return send(res, 200, { ok: true });
  }
  const b = await body(req);
  const type = TYPES.includes(b.type) ? b.type : 'aparelho';
  if (req.method === 'POST') {
    const name = str(b.name, 60);
    if (!name) throw bad('Dê um nome à categoria.');
    const [r] = await q(`INSERT INTO categories(name,type,icon,position) VALUES ($1,$2,$3,(SELECT coalesce(max(position),0)+1 FROM categories)) RETURNING id,name,type,icon`,
      [name, type, type === 'aparelho' ? 'phone' : 'case']);
    return send(res, 201, r);
  }
  const id = int(query(req).id, 1, 2e9);
  const name = str(b.name, 60);
  const [r] = await q(`UPDATE categories SET name=coalesce(nullif($1,''),name), type=$2 WHERE id=$3 RETURNING id,name,type,icon`, [name, type, id]);
  r ? send(res, 200, r) : fail(res, 404, 'Categoria não encontrada.');
});
