// POST /api/bulk-promo {cat?, percent}  → aplica desconto em vários produtos (percent 0 = tira promoções)
// POST /api/bulk-promo {restore:[{id,promo}]} → desfazer
import { adminHandler, body, q, send, int, money } from './_lib.js';
import { mapProduct } from './_map.js';

export default adminHandler(['POST'], async (req, res) => {
  const b = await body(req);
  if (Array.isArray(b.restore)) {
    for (const r of b.restore.slice(0, 2000)) await q('UPDATE products SET promo=$1, updated_at=now() WHERE id=$2', [money(r.promo), int(r.id, 1, 2e9)]);
  } else {
    const pct = int(b.percent, 0, 90);
    const cat = b.cat ? int(b.cat, 1, 2e9) : null;
    await q(`UPDATE products SET promo = CASE WHEN $1::int = 0 THEN 0 ELSE round(price * (100 - $1::int) / 100) END, updated_at=now()
             WHERE ($2::int IS NULL OR category_id = $2::int)`, [pct, cat]);
  }
  const rows = await q('SELECT * FROM products ORDER BY created_at DESC, id DESC');
  send(res, 200, rows.map(mapProduct));
});
