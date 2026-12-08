// Empresas de demonstração (Marcelo e Ronaldo), com bots e logins de teste.
// Usado pelo "npm run seed" e pela criação automática no primeiro acesso.
import bcrypt from 'bcryptjs';

export function empresasDemo(env = process.env) {
  return EMPRESAS(env);
}

const EMPRESAS = (env) => [
  {
    id: 'marcelo-materiais',
    nome: 'Marcelo Materiais de Construção',
    cor: '#D85A30',
    phoneNumberId: env.MARCELO_PHONE_NUMBER_ID || 'teste-marcelo',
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
    phoneNumberId: env.RONALDO_PHONE_NUMBER_ID || 'teste-ronaldo',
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

export async function gravarDemo(db, env = process.env) {
  const lista = empresasDemo(env);
  for (const e of lista) {
    await db.execute({
      sql: `INSERT INTO empresas (id, nome, cor, phone_number_id, fluxo) VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET nome = excluded.nome, cor = excluded.cor,
              phone_number_id = excluded.phone_number_id, fluxo = excluded.fluxo`,
      args: [e.id, e.nome, e.cor, e.phoneNumberId, JSON.stringify(e.fluxo)],
    });
    const existe = await db.execute({ sql: 'SELECT id FROM usuarios WHERE email = ?', args: [e.usuario.email] });
    if (!existe.rows.length) {
      const hash = await bcrypt.hash(e.usuario.senha, 10);
      await db.execute({
        sql: 'INSERT INTO usuarios (empresa_id, nome, email, senha_hash) VALUES (?, ?, ?, ?)',
        args: [e.id, e.usuario.nome, e.usuario.email, hash],
      });
    }
  }
  return lista;
}
