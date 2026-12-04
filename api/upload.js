// POST /api/upload {data:"data:image/jpeg;base64,..."} → envia a foto (já reduzida no navegador) ao Vercel Blob.
import { put } from '@vercel/blob';
import { adminHandler, body, send, bad } from './_lib.js';

export default adminHandler(['POST'], async (req, res) => {
  const b = await body(req);
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(b.data || ''));
  if (!m) throw bad('Envie uma imagem JPG, PNG ou WebP.');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 3 * 1024 * 1024) throw bad('Foto muito grande (máx. 3 MB).');
  const sig = buf.subarray(0, 12);
  const real = sig[0] === 0xff && sig[1] === 0xd8 && sig[2] === 0xff ? 'jpeg'
    : sig.toString('hex', 0, 8) === '89504e470d0a1a0a' ? 'png'
    : sig.toString('ascii', 0, 4) === 'RIFF' && sig.toString('ascii', 8, 12) === 'WEBP' ? 'webp' : null;
  if (!real || real !== m[1]) throw bad('O arquivo não é uma imagem válida.');
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw Object.assign(new Error('Armazenamento de fotos não configurado (Vercel Blob).'), { expose: true, status: 500 });
  const blob = await put(`produtos/${Date.now()}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`, buf, { access: 'public', contentType: 'image/' + m[1], addRandomSuffix: true });
  send(res, 201, { url: blob.url });
});
