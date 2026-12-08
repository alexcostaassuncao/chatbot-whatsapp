// Cria as duas empresas de teste, os bots e os logins.
// Rodar com: npm run seed   (pode rodar de novo, ele só atualiza)
import fs from 'node:fs';
import { createClient } from '@libsql/client';
import { criarTabelas } from '../lib/schema.mjs';
import { gravarDemo } from '../lib/demo.mjs';

// Lê o .env.local, se existir
if (fs.existsSync('.env.local')) {
  for (const linha of fs.readFileSync('.env.local', 'utf8').split('\n')) {
    const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const db = createClient({
  url: process.env.TURSO_DATABASE_URL || 'file:local.db',
  authToken: process.env.TURSO_AUTH_TOKEN || undefined,
});
await criarTabelas(db);

const lista = await gravarDemo(db);
for (const e of lista) {
  console.log(`✔ ${e.nome} — login: ${e.usuario.email} / ${e.usuario.senha} — número: ${e.phoneNumberId}`);
}
console.log('\nPronto! Rode "npm run dev" e abra http://localhost:3000');
