# Chatbot WhatsApp — protótipo multiempresa

Painel de atendimento + chatbot de menu, com várias empresas separadas no mesmo sistema.
Vem com duas empresas de teste: **Marcelo Materiais de Construção** e **Ronaldo Veículos**.

Stack: Next.js (Vercel) + Turso (banco SQL). Tudo no plano gratuito, sem cartão.

---

## O que tem dentro

| Tela / rota | O que faz |
|---|---|
| `/login` | Login da equipe. Cada usuário é ligado a uma empresa. |
| `/painel` | Caixa de entrada (atualiza a cada 2 s): conversas, conversa aberta, dados do contato. Assumir, devolver ao bot, finalizar. |
| `/simulador` | Finge ser o WhatsApp de um cliente, para testar sem a Meta. |
| `/api/webhook` | Recebe mensagens do WhatsApp real (API oficial da Meta). |
| `lib/bot.js` | O motor do bot (menu, respostas, transferência para humano). |
| `lib/schema.mjs` | As tabelas do banco (criadas sozinhas). |
| `scripts/seed.mjs` | Cria as empresas de teste, os bots e os logins. |

## Como as empresas ficam separadas
O login guarda o `empresa_id` num cookie assinado. Toda consulta do painel filtra por esse id
(`WHERE empresa_id = ?`). Um usuário do Ronaldo que tente abrir uma conversa do Marcelo recebe
"Conversa não encontrada".

## Tabelas
```
empresas    id, nome, cor, phone_number_id (número do WhatsApp), fluxo (bot em JSON)
usuarios    empresa_id, nome, email, senha_hash
conversas   empresa_id, telefone, nome, status, atendente, última mensagem, não lidas
mensagens   conversa_id, texto, origem (cliente, bot, atendente, sistema)
processadas ids de mensagens da Meta já recebidas (evita duplicadas)
```

---

## Rodar no PC (sem criar conta em nada)
Precisa do Node 20 ou mais novo.
```bash
cp .env.example .env.local     # no Windows: copy .env.example .env.local
npm install
npm run seed                   # cria local.db com as 2 empresas
npm run dev
```
1. Abra `http://localhost:3000/simulador`, escolha a empresa e mande "oi".
2. Em outra aba, `http://localhost:3000/login` → `marcelo@teste.com` / `teste123`.
3. Responda "4" no simulador: a conversa vai para a fila. Assuma e responda pelo painel.
4. Entre como `ronaldo@teste.com` / `teste123`: as conversas do Marcelo não aparecem.

---

## Subir na internet (Turso + Vercel, grátis)

### Turso
1. turso.tech → crie um banco (região mais próxima: São Paulo, se disponível).
2. Copie a **URL** (`libsql://...`) e gere um **token**.
3. No `.env.local`, troque `TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN` e rode `npm run seed`.

### Jeito mais fácil: integração Turso na Vercel
Na Vercel: projeto → **Storage** → **Turso** → criar/conectar banco. A integração cadastra
`TURSO_DATABASE_URL` e `TURSO_AUTH_TOKEN` sozinha. As empresas de teste são criadas
automaticamente no primeiro acesso (`DEMO_AUTOMATICA`, ligada por padrão).

### Vercel
1. Suba o projeto para o GitHub (o `.env.local` e o `local.db` não vão: estão no `.gitignore`).
2. Vercel → Add New → Project → importe o repositório.
3. Em Environment Variables, cadastre: `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`,
   `SESSION_SECRET` (opcional), `SIMULADOR_ATIVO`, e as do WhatsApp quando tiver.
4. Deploy.

> O plano Hobby da Vercel é para uso pessoal/não comercial. Para clientes pagantes, use o Pro.

---

## Conectar o WhatsApp real
1. developers.facebook.com → criar app (tipo Empresa) → adicionar **WhatsApp**.
   A Meta dá um número de teste gratuito.
2. Em **WhatsApp → Configuração da API**:
   - copie o **token temporário** (dura 24 h) e o **ID do número de telefone**;
   - em "Para", adicione e confirme **o seu celular** como destinatário.
3. Variáveis (Vercel e `.env.local`):
   - `WHATSAPP_TOKEN` = token
   - `MARCELO_PHONE_NUMBER_ID` = ID do número
   - `WHATSAPP_VERIFY_TOKEN` = uma senha que você inventa
   - `WHATSAPP_APP_SECRET` = Configurações do app → Básico → Chave secreta do app
4. Rode `npm run seed` (com o Turso no `.env.local`) para ligar o número à empresa Marcelo.
   Faça redeploy na Vercel depois de mudar variáveis.
5. **WhatsApp → Configuração → Webhook**: URL `https://SEU-SITE.vercel.app/api/webhook`,
   o mesmo token de verificação, e assine o campo **messages**.
6. Do seu celular, mande "oi" para o número de teste.

Para uso contínuo, troque o token temporário por um permanente (usuário do sistema no Meta Business)
e coloque `SIMULADOR_ATIVO=false`.

---

## Próximos passos
- Tela para editar o fluxo do bot pelo painel (hoje fica no `scripts/seed.mjs`).
- Tela de administrador para cadastrar empresas e atendentes.
- Cada cliente com o próprio token da Meta (Embedded Signup como Tech Provider).
- Imagens e áudios (hoje chegam como "[image]", "[audio]").
