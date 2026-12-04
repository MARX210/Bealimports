// Estrutura do banco (Postgres / Neon). Roda sozinha na primeira chamada da API.
// O mesmo conteúdo está em db/schema.sql para quem quiser rodar manualmente no console do Neon.
import bcrypt from 'bcryptjs';

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  pass_hash TEXT NOT NULL,
  token_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'aparelho' CHECK (type IN ('aparelho','acessorio')),
  icon TEXT NOT NULL DEFAULT 'phone',
  position INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category_id INT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  cond TEXT NOT NULL DEFAULT 'Novo' CHECK (cond IN ('Novo','Seminovo','Vitrine')),
  storage TEXT NOT NULL DEFAULT '',
  color TEXT NOT NULL DEFAULT '',
  battery INT,
  compat TEXT NOT NULL DEFAULT '',
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  promo NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (promo >= 0),
  stock INT NOT NULL DEFAULT 0 CHECK (stock >= 0),
  min_stock INT NOT NULL DEFAULT 1 CHECK (min_stock >= 0),
  visible BOOLEAN NOT NULL DEFAULT true,
  featured BOOLEAN NOT NULL DEFAULT false,
  description TEXT NOT NULL DEFAULT '',
  img TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS products_category_idx ON products(category_id);
CREATE INDEX IF NOT EXISTS products_visible_idx ON products(visible);
CREATE TABLE IF NOT EXISTS banners (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT true,
  position INT NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL
);
CREATE TABLE IF NOT EXISTS login_log (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL DEFAULT '',
  ip TEXT NOT NULL DEFAULT '',
  ok BOOLEAN NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_log_at_idx ON login_log(at);
CREATE TABLE IF NOT EXISTS login_attempts (
  ip TEXT PRIMARY KEY,
  fails INT NOT NULL DEFAULT 0,
  last_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;

export const DEFAULT_STORE = {
  card: 18,
  bol: 48,
  bolNote: 'Parcelamento no boleto mediante análise bancária.',
  instagram: 'bealimports',
  stores: [
    { name: 'Luther King', sub: 'Primeira unidade', addr: 'Rua Antônio Marcelo, 414 · Bairro Luther King', wa: '46991303973', img: '/loja1.jpg' },
    { name: 'Cristo Rei', sub: 'Segunda unidade', addr: 'Av. Pref. Guiomar de Jesus Lopes, 45', wa: '46991147515', img: '/loja2.jpg' }
  ]
};

const CATS = [
  ['iPhones', 'aparelho', 'phone'], ['Android', 'aparelho', 'phone'], ['Fones', 'acessorio', 'ear'],
  ['Smartwatch', 'aparelho', 'watch'], ['Capinhas e películas', 'acessorio', 'case'], ['Carregadores', 'acessorio', 'plug']
];
// [nome, categoria, condição, armazenamento, cor, bateria, compat, preço, promo, estoque, mínimo, destaque, foto, descrição]
const PRODUCTS = [
  ['iPhone 16 Pro Max', 'iPhones', 'Novo', '256GB', 'Titânio deserto', null, '', 9499, 8999, 3, 2, true, '/img/iphone-16-pro-max.jpg', 'Lacrado, 1 ano de garantia Apple. Nota fiscal.'],
  ['iPhone 16', 'iPhones', 'Novo', '128GB', 'Ultramarino', null, '', 5999, 0, 5, 2, true, '/img/iphone-16.jpg', 'Lacrado, 1 ano de garantia Apple.'],
  ['iPhone 16e', 'iPhones', 'Novo', '128GB', 'Preto', null, '', 4299, 3999, 4, 2, false, '/img/iphone-16e.jpg', 'Lacrado, 1 ano de garantia Apple.'],
  ['iPhone 15', 'iPhones', 'Seminovo', '128GB', 'Rosa', 89, '', 3999, 3699, 2, 1, true, '/img/iphone-15.jpg', 'Revisado pela assistência Beal, sem marcas de uso. 90 dias de garantia da loja.'],
  ['iPhone 13 Pro', 'iPhones', 'Seminovo', '128GB', 'Azul-sierra', 86, '', 3299, 2999, 1, 1, false, '/img/iphone-13-pro.jpg', 'Revisado, acompanha capinha MagSafe.'],
  ['iPhone 14 Pro', 'iPhones', 'Seminovo', '256GB', 'Roxo-profundo', 91, '', 4699, 0, 0, 1, false, '/img/iphone-14-pro.jpg', 'Revisado, 90 dias de garantia da loja.'],
  ['Xiaomi 17 Ultra', 'Android', 'Novo', '512GB', 'Branco', null, '', 7999, 7499, 2, 1, true, '/img/xiaomi-17-ultra.jpg', 'Câmera Leica, lacrado.'],
  ['AirPods Pro 2', 'Fones', 'Novo', '', 'Branco', null, 'iPhone e Android', 1799, 1599, 4, 2, false, '/img/airpods-pro-2.jpg', 'Cancelamento de ruído, case USB-C.'],
  ['Apple Watch SE 40mm', 'Smartwatch', 'Novo', 'GPS', 'Prateado', null, '', 2399, 0, 2, 1, false, '/img/apple-watch-se.jpg', 'Lacrado, pulseira esportiva.'],
  ['Capinha de silicone Apple', 'Capinhas e películas', 'Novo', '', 'Preto', null, 'iPhone 17', 299, 249, 6, 10, false, '/img/capinha-silicone.jpg', 'Original, compatível com MagSafe.']
];
const BANNERS = ['Até 48x no boleto*', '18x no cartão', 'Compramos seu iPhone'];

/** Popula só o que estiver vazio. Nunca sobrescreve dados do dono. */
export async function seed(c) {
  const email = (process.env.ADMIN_EMAIL || 'dono@beal.com').toLowerCase();
  const { rows: [u] } = await c.query('SELECT count(*)::int AS n FROM users');
  if (!u.n) {
    const pass = process.env.ADMIN_PASSWORD || 'beal2026';
    await c.query('INSERT INTO users(email, pass_hash) VALUES ($1,$2) ON CONFLICT DO NOTHING', [email, await bcrypt.hash(pass, 10)]);
  }
  await c.query(`INSERT INTO settings(key, value) VALUES ('store', $1) ON CONFLICT (key) DO NOTHING`, [JSON.stringify(DEFAULT_STORE)]);

  const { rows: [k] } = await c.query('SELECT count(*)::int AS n FROM categories');
  if (k.n) return;
  await c.query('BEGIN');
  try {
    const ids = {};
    for (const [i, [name, type, icon]] of CATS.entries()) {
      const { rows } = await c.query('INSERT INTO categories(name,type,icon,position) VALUES ($1,$2,$3,$4) RETURNING id', [name, type, icon, i]);
      ids[name] = rows[0].id;
    }
    if (process.env.SEED_DEMO !== 'false') {
      for (const p of PRODUCTS) {
        await c.query(`INSERT INTO products(name,category_id,cond,storage,color,battery,compat,price,promo,stock,min_stock,featured,img,description)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`, [p[0], ids[p[1]], ...p.slice(2)]);
      }
      for (const [i, t] of BANNERS.entries()) await c.query('INSERT INTO banners(title,active,position) VALUES ($1,true,$2)', [t, i]);
    }
    await c.query('COMMIT');
  } catch (e) { await c.query('ROLLBACK'); throw e; }
}
