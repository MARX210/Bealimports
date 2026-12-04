// Produtos do painel.
// GET    /api/products            → todos (inclusive ocultos)
// POST   /api/products            → cria
// PUT    /api/products?id=1       → atualiza campos enviados (estoque, visível, promoção, tudo)
// DELETE /api/products?id=1       → exclui
import { adminHandler, body, query, q, send, fail, str, money, int, bad } from './_lib.js';
import { mapProduct } from './_map.js';

const CONDS = ['Novo', 'Seminovo', 'Vitrine'];

function clean(b, partial) {
  const o = {};
  const has = k => !partial || k in b;
  if (has('name')) { o.name = str(b.name, 120); if (!o.name) throw bad('Dê um nome ao produto.'); }
  if (has('cat')) { o.category_id = int(b.cat, 1, 2e9); }
  if (has('cond')) { o.cond = CONDS.includes(b.cond) ? b.cond : 'Novo'; }
  if (has('storage')) o.storage = str(b.storage, 40);
  if (has('color')) o.color = str(b.color, 40);
  if (has('battery')) o.battery = b.battery === '' || b.battery == null ? null : int(b.battery, 0, 100);
  if (has('compat')) o.compat = str(b.compat, 80);
  if (has('price')) { o.price = money(b.price); if (!o.price) throw bad('Informe o preço.'); }
  if (has('promo')) o.promo = money(b.promo);
  if (has('stock')) o.stock = int(b.stock, 0, 1e6);
  if (has('min')) o.min_stock = int(b.min, 0, 1e6);
  if (has('visible')) o.visible = !!b.visible;
  if (has('featured')) o.featured = !!b.featured;
  if (has('desc')) o.description = str(b.desc, 1000);
  if (has('img')) {
    o.img = str(b.img, 500);
    if (o.img && !/^(https:\/\/[^\s"'<>]+|\/img\/[\w.-]+)$/.test(o.img)) throw bad('Foto inválida.');
  }
  return o;
}

export default adminHandler(['GET', 'POST', 'PUT', 'DELETE'], async (req, res) => {
  if (req.method === 'GET') {
    const rows = await q('SELECT * FROM products ORDER BY created_at DESC, id DESC');
    return send(res, 200, rows.map(mapProduct));
  }
  if (req.method === 'DELETE') {
    const id = int(query(req).id, 1, 2e9);
    const [r] = await q('DELETE FROM products WHERE id=$1 RETURNING *', [id]);
    return r ? send(res, 200, mapProduct(r)) : fail(res, 404, 'Produto não encontrado.');
  }
  const b = await body(req);
  if (req.method === 'POST') {
    const o = clean(b, false);
    if (o.promo && o.promo >= o.price) throw bad('O preço promocional precisa ser menor que o preço normal.');
    const keys = Object.keys(o);
    const [r] = await q(`INSERT INTO products(${keys.join(',')}) VALUES (${keys.map((_, i) => '$' + (i + 1)).join(',')}) RETURNING *`, keys.map(k => o[k]));
    return send(res, 201, mapProduct(r));
  }
  // PUT
  const id = int(query(req).id, 1, 2e9);
  const o = clean(b, true);
  const [cur] = await q('SELECT price, promo FROM products WHERE id=$1', [id]);
  if (!cur) return fail(res, 404, 'Produto não encontrado.');
  const price = o.price ?? +cur.price, promo = o.promo ?? +cur.promo;
  if (promo && promo >= price) throw bad('O preço promocional precisa ser menor que o preço normal.');
  const keys = Object.keys(o);
  if (!keys.length) throw bad('Nada para salvar.');
  const [r] = await q(`UPDATE products SET ${keys.map((k, i) => `${k}=$${i + 1}`).join(', ')}, updated_at=now() WHERE id=$${keys.length + 1} RETURNING *`, [...keys.map(k => o[k]), id]);
  send(res, 200, mapProduct(r));
});
