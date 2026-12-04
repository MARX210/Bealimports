// GET /api/public — tudo que a vitrine precisa, sem login.
import { handler, q, send } from './_lib.js';
import { mapProduct } from './_map.js';

export default handler(['GET'], async (req, res) => {
  const [cats, prods, banners, [store]] = await Promise.all([
    q('SELECT id, name, type, icon FROM categories ORDER BY position, id'),
    q('SELECT * FROM products WHERE visible ORDER BY featured DESC, updated_at DESC'),
    q('SELECT id, title FROM banners WHERE active ORDER BY position, id'),
    q("SELECT value FROM settings WHERE key='store'")
  ]);
  res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=60');
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ cats, products: prods.map(mapProduct), banners, store: store?.value || {} }));
});
