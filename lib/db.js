// Conexão com o banco. No PC usa um arquivo local (file:local.db);
// na Vercel usa o Turso (libsql://...).
import { createClient } from '@libsql/client';
import { criarTabelas } from './schema.mjs';
import { gravarDemo } from './demo.mjs';

let cliente;
let pronto;

export async function db() {
  if (!cliente) {
    cliente = createClient({
      url: process.env.TURSO_DATABASE_URL || 'file:local.db',
      authToken: process.env.TURSO_AUTH_TOKEN || undefined,
    });
    pronto = (async () => {
      await criarTabelas(cliente);
      // Protótipo: garante as empresas de teste (Marcelo e Ronaldo) a cada início.
      // Desligue com DEMO_AUTOMATICA=false quando tiver clientes de verdade.
      if (process.env.DEMO_AUTOMATICA !== 'false') await gravarDemo(cliente);
    })();
  }
  await pronto;
  return cliente;
}

// Converte o resultado do banco em objetos simples
export function linhas(resultado) {
  return resultado.rows.map((row) =>
    Object.fromEntries(resultado.columns.map((coluna, i) => [coluna, row[i]]))
  );
}

export async function uma(sql, args = []) {
  const d = await db();
  return linhas(await d.execute({ sql, args }))[0] || null;
}

export async function varias(sql, args = []) {
  const d = await db();
  return linhas(await d.execute({ sql, args }));
}

export async function executar(sql, args = []) {
  const d = await db();
  return d.execute({ sql, args });
}
