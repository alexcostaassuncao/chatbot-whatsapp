// Estrutura do banco (Turso / SQLite). As tabelas são criadas sozinhas
// na primeira vez que o sistema roda.
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS empresas (
    id TEXT PRIMARY KEY,
    nome TEXT NOT NULL,
    cor TEXT,
    phone_number_id TEXT UNIQUE,
    fluxo TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id TEXT NOT NULL REFERENCES empresas(id),
    nome TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    senha_hash TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS conversas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    empresa_id TEXT NOT NULL REFERENCES empresas(id),
    telefone TEXT NOT NULL,
    nome TEXT,
    status TEXT NOT NULL DEFAULT 'bot',
    atendente_id INTEGER,
    atendente_nome TEXT,
    ultima_mensagem TEXT,
    nao_lidas INTEGER NOT NULL DEFAULT 0,
    atualizado_em INTEGER NOT NULL,
    criado_em INTEGER NOT NULL,
    UNIQUE (empresa_id, telefone)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_conversas_empresa ON conversas (empresa_id, atualizado_em)`,
  `CREATE TABLE IF NOT EXISTS mensagens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversa_id INTEGER NOT NULL REFERENCES conversas(id),
    texto TEXT NOT NULL,
    origem TEXT NOT NULL,
    autor_nome TEXT,
    criado_em INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_mensagens_conversa ON mensagens (conversa_id, id)`,
  `CREATE TABLE IF NOT EXISTS webhook_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    em INTEGER NOT NULL,
    resumo TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS processadas (
    msg_id TEXT PRIMARY KEY,
    em INTEGER NOT NULL
  )`,
];

export async function criarTabelas(cliente) {
  for (const sql of SCHEMA) await cliente.execute(sql);
}
