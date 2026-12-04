// Utilidades compartilhadas pelas funções da API (banco, sessão, respostas).
import pg from 'pg';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { SCHEMA, seed } from '../db/schema.js';

const { Pool } = pg;
let pool;
let ready;

export function db() {
  if (!pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('DATABASE_URL não configurada');
    const local = /localhost|127\.0\.0\.1/.test(url);
    pool = new Pool({ connectionString: url, ssl: local ? false : { rejectUnauthorized: false }, max: 3 });
  }
  return pool;
}

/** Cria as tabelas na primeira chamada e popula os dados iniciais se o banco estiver vazio. */
export async function ensureDb() {
  if (!ready) {
    ready = (async () => {
      const c = await db().connect();
      try {
        await c.query(SCHEMA);
        await seed(c);
      } finally { c.release(); }
    })().catch(e => { ready = null; throw e; });
  }
  return ready;
}

export const q = async (text, params) => (await db().query(text, params)).rows;

/* ---------- respostas ---------- */
export function send(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}
export const fail = (res, status, error) => send(res, status, { error });

export async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}

export function query(req) {
  return Object.fromEntries(new URL(req.url, 'http://x').searchParams);
}

/** Envolve um handler: garante o banco, trata erros e métodos permitidos. */
export function handler(methods, fn) {
  return async (req, res) => {
    try {
      if (!methods.includes(req.method)) return fail(res, 405, 'Método não permitido');
      await ensureDb();
      await fn(req, res);
    } catch (e) {
      console.error(e);
      if (!res.headersSent) fail(res, e.status || 500, e.expose ? e.message : 'Erro no servidor. Tente de novo.');
    }
  };
}

/* ---------- sessão ---------- */
const COOKIE = 'beal_session';
const secret = () => {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw Object.assign(new Error('JWT_SECRET precisa ter 32+ caracteres'), { expose: true });
  return new TextEncoder().encode(s);
};

export async function createSession(res, user, remember) {
  const maxAge = remember ? 60 * 60 * 24 * 30 : 60 * 60 * 12;
  const token = await new SignJWT({ uid: user.id, email: user.email, v: user.token_version })
    .setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime(`${maxAge}s`).sign(secret());
  const secure = process.env.VERCEL ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`);
}
export function clearSession(res) {
  const secure = process.env.VERCEL ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
}

/** Retorna o usuário logado ou null. Senha trocada invalida sessões antigas (token_version). */
export async function currentUser(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='));
  if (!raw) return null;
  try {
    const { payload } = await jwtVerify(raw.slice(COOKIE.length + 1), secret());
    const [u] = await q('SELECT id, email, token_version FROM users WHERE id=$1', [payload.uid]);
    if (!u || u.token_version !== payload.v) return null;
    return u;
  } catch { return null; }
}

/** Igual a handler(), mas exige login. Também bloqueia POST/PUT/DELETE vindos de outro site. */
export function adminHandler(methods, fn) {
  return handler(methods, async (req, res) => {
    if (req.method !== 'GET') {
      // pedido que muda dados precisa vir do próprio site (Origin ou Referer iguais ao domínio)
      const src = req.headers.origin || req.headers.referer;
      let host = null;
      try { host = src ? new URL(src).host : null; } catch { host = null; }
      if (!host || host !== req.headers.host) return fail(res, 403, 'Origem não permitida');
    }
    const user = await currentUser(req);
    if (!user) return fail(res, 401, 'Faça login novamente.');
    await fn(req, res, user);
  });
}

export const hash = p => bcrypt.hash(p, 10);
export const check = (p, h) => bcrypt.compare(p, h);

/* ---------- validação ---------- */
export const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);
export const money = v => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0;
};
export const int = (v, min = 0, max = 1e6) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min;
};
export const bad = msg => Object.assign(new Error(msg), { expose: true, status: 400 });
