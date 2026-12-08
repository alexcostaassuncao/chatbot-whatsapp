// Cria as duas empresas de teste, os bots e os logins.
// Rodar com: npm run seed   (pode rodar de novo, ele só atualiza)
import fs from 'node:fs';
import { createClient } from '@libsql/client';
import bcrypt from 'bcryptjs';
import { criarTabelas } from '../lib/schema.mjs';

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

const empresas = [
  {
    id: 'marcelo-materiais',
    nome: 'Marcelo Materiais de Construção',
    cor: '#D85A30',
    phoneNumberId: process.env.MARCELO_PHONE_NUMBER_ID || 'teste-marcelo',
    usuario: { email: 'marcelo@teste.com', senha: 'teste123', nome: 'Marcelo' },
    fluxo: {
      boasVindas: 'Olá! Bem-vindo à Marcelo Materiais de Construção. Como podemos ajudar? Responda com o número:',
      msgInvalida: 'Não entendi sua resposta. Digite o número de uma das opções:',
      opcoes: [
        { tecla: '1', titulo: 'Fazer orçamento', resposta: 'Ótimo! Envie a lista de materiais e as quantidades que um vendedor já monta seu orçamento.', transferir: true },
        { tecla: '2', titulo: 'Status da entrega', resposta: 'Me informe o número do seu pedido que um atendente vai verificar para você.', transferir: true },
        { tecla: '3', titulo: 'Horário de funcionamento', resposta: 'Atendemos de segunda a sexta, das 7h às 18h, e sábado das 7h às 12h.\n\nDigite "menu" para ver as opções de novo.', transferir: false },
        { tecla: '4', titulo: 'Falar com um vendedor', resposta: 'Certo! Já vou te passar para um vendedor.', transferir: true },
      ],
    },
  },
  {
    id: 'ronaldo-veiculos',
    nome: 'Ronaldo Veículos',
    cor: '#185FA5',
    phoneNumberId: process.env.RONALDO_PHONE_NUMBER_ID || 'teste-ronaldo',
    usuario: { email: 'ronaldo@teste.com', senha: 'teste123', nome: 'Ronaldo' },
    fluxo: {
      boasVindas: 'Olá! Aqui é a Ronaldo Veículos. Em que podemos ajudar? Responda com o número:',
      msgInvalida: 'Não entendi. Escolha uma das opções abaixo:',
      opcoes: [
        { tecla: '1', titulo: 'Ver carros disponíveis', resposta: 'Me conte qual modelo ou faixa de preço você procura que um vendedor te mostra as opções.', transferir: true },
        { tecla: '2', titulo: 'Simular financiamento', resposta: 'Para simular, me diga o carro de interesse e o valor de entrada. Um consultor vai te responder.', transferir: true },
        { tecla: '3', titulo: 'Agendar test drive', resposta: 'Ótimo! Qual dia e horário ficam bons para você? Um vendedor vai confirmar.', transferir: true },
        { tecla: '4', titulo: 'Endereço e horário', resposta: 'Funcionamos de segunda a sábado, das 8h às 18h.\n\nDigite "menu" para ver as opções de novo.', transferir: false },
      ],
    },
  },
];

for (const e of empresas) {
  await db.execute({
    sql: `INSERT INTO empresas (id, nome, cor, phone_number_id, fluxo) VALUES (?, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET nome = excluded.nome, cor = excluded.cor,
            phone_number_id = excluded.phone_number_id, fluxo = excluded.fluxo`,
    args: [e.id, e.nome, e.cor, e.phoneNumberId, JSON.stringify(e.fluxo)],
  });
  const hash = await bcrypt.hash(e.usuario.senha, 10);
  await db.execute({
    sql: `INSERT INTO usuarios (empresa_id, nome, email, senha_hash) VALUES (?, ?, ?, ?)
          ON CONFLICT(email) DO UPDATE SET empresa_id = excluded.empresa_id, nome = excluded.nome,
            senha_hash = excluded.senha_hash`,
    args: [e.id, e.usuario.nome, e.usuario.email, hash],
  });
  console.log(`✔ ${e.nome} — login: ${e.usuario.email} / ${e.usuario.senha} — número: ${e.phoneNumberId}`);
}

console.log('\nPronto! Rode "npm run dev" e abra http://localhost:3000');
