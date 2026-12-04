# Beal Imports — vitrine + painel do dono

Site oficial da Beal Imports (Francisco Beltrão · PR).

- **`/`** — vitrine pública: produtos, promoções, parcelamento, "Compramos seu iPhone", as duas lojas e o botão de WhatsApp com mensagem pronta.
- **`/admin`** — painel do dono, com login. Esse link não aparece em nenhum lugar do site.

O dono cadastra os aparelhos (com foto tirada pelo celular), os preços, o estoque e as promoções. Também escolhe o que aparece na vitrine. Toda mudança aparece no site na hora.

## Tecnologias

| Parte | O que usa |
|---|---|
| Front | HTML + CSS + JS (Vite), mobile first |
| API | Funções Node em `/api` (Vercel) |
| Banco | **Neon Postgres**, projeto `beal-imports`, região São Paulo |
| Fotos | Vercel Blob |
| Login | Senha com bcrypt e sessão em cookie `HttpOnly`. Depois de 5 tentativas erradas, bloqueia por 15 minutos |

## Variáveis de ambiente (Vercel → Settings → Environment Variables)

| Nome | Para quê |
|---|---|
| `DATABASE_URL` | String de conexão do Neon (painel do Neon → Connect) |
| `JWT_SECRET` | Frase aleatória com 32 caracteres ou mais (assina o login) |
| `BLOB_READ_WRITE_TOKEN` | Criada sozinha quando você liga um Blob Store ao projeto na Vercel |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Opcional: só usadas se o banco estiver vazio |

O banco já foi criado e populado. Se um dia você apontar para um banco vazio, a API cria as tabelas sozinha na primeira visita (`db/schema.sql` tem a estrutura).

## Rodar no computador

```bash
npm install
cp .env.example .env   # preencha DATABASE_URL e JWT_SECRET
npm run dev            # http://localhost:3000  e  http://localhost:3000/admin
```

## Publicar

1. Suba o código para o GitHub (`MARX210/Bealimports`).
2. Na Vercel: **Add New → Project →** importe o repositório. O preset Vite é detectado sozinho.
3. Coloque `DATABASE_URL` e `JWT_SECRET` em Environment Variables.
4. Em **Storage → Create → Blob**, ligue o Blob ao projeto. Isso cria o `BLOB_READ_WRITE_TOKEN`.
5. Faça o deploy. Depois de publicado, troque a senha do painel na aba **Loja**.

## Estrutura

```
api/            funções da API (public, login, session, products, bulk-promo, categories, banners, settings, upload)
db/             estrutura do banco + dados iniciais
src/            main.js (vitrine + painel) e style.css
public/         fotos das lojas e fotos de demonstração dos produtos
index.html      página única (o /admin usa a mesma página)
vercel.json     rotas, região gru1 (São Paulo) e cabeçalhos de segurança
```

As fotos de demonstração vêm do Wikimedia Commons (ver `public/img/CREDITOS.txt`). Quando o dono trocar todas pelas fotos reais, o crédito some do site sozinho.

## Próximas versões (fora deste escopo)

Vendas, encomendas, faturamento e gráficos.
