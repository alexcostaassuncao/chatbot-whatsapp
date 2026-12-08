// Motor do chatbot. Toda mensagem que chega (do WhatsApp real ou do simulador)
// passa por receberMensagem(), sempre dentro da empresa certa.
import { uma, executar } from './db';
import { enviarWhatsApp } from './whatsapp';

export const TELEFONE_VALIDO = /^\d{8,20}$/;

const opcoesTexto = (fluxo) => fluxo.opcoes.map((o) => `${o.tecla} - ${o.titulo}`).join('\n');
export const textoMenu = (fluxo) => `${fluxo.boasVindas}\n\n${opcoesTexto(fluxo)}`;

export async function salvarMensagem(conversaId, texto, origem, autorNome = null) {
  await executar(
    'INSERT INTO mensagens (conversa_id, texto, origem, autor_nome, criado_em) VALUES (?, ?, ?, ?, ?)',
    [conversaId, texto, origem, autorNome, Date.now()]
  );
}

async function responderBot(empresa, conversaId, telefone, texto) {
  await salvarMensagem(conversaId, texto, 'bot', 'Bot');
  await executar('UPDATE conversas SET ultima_mensagem = ?, atualizado_em = ? WHERE id = ?', [
    texto,
    Date.now(),
    conversaId,
  ]);
  await enviarWhatsApp(empresa.phone_number_id, telefone, texto);
}

export async function receberMensagem({ empresaId, telefone, nome, texto }) {
  const empresa = await uma('SELECT * FROM empresas WHERE id = ?', [empresaId]);
  if (!empresa) throw new Error(`Empresa não encontrada: ${empresaId}`);
  const fluxo = JSON.parse(empresa.fluxo);
  const agora = Date.now();

  let conversa = await uma('SELECT * FROM conversas WHERE empresa_id = ? AND telefone = ?', [
    empresaId,
    telefone,
  ]);
  const conversaNova = !conversa || conversa.status === 'finalizada';

  if (!conversa) {
    const r = await executar(
      `INSERT INTO conversas (empresa_id, telefone, nome, status, ultima_mensagem, nao_lidas, atualizado_em, criado_em)
       VALUES (?, ?, ?, 'bot', ?, 0, ?, ?)`,
      [empresaId, telefone, nome || telefone, texto, agora, agora]
    );
    conversa = { id: Number(r.lastInsertRowid), status: 'bot' };
  }
  const conversaId = Number(conversa.id);

  await salvarMensagem(conversaId, texto, 'cliente', nome || telefone);
  await executar(
    `UPDATE conversas
       SET nome = COALESCE(?, nome), ultima_mensagem = ?, atualizado_em = ?, nao_lidas = nao_lidas + 1
       ${conversaNova ? ", status = 'bot', atendente_id = NULL, atendente_nome = NULL" : ''}
     WHERE id = ?`,
    [nome || null, texto, agora, conversaId]
  );

  // Primeira mensagem (ou cliente voltando depois de finalizar): boas-vindas
  if (conversaNova) {
    await responderBot(empresa, conversaId, telefone, textoMenu(fluxo));
    return;
  }

  // Se já está com um humano (fila ou atendimento), o bot fica quieto
  if (conversa.status !== 'bot') return;

  const escolha = texto.trim().toLowerCase();
  if (escolha === 'menu') {
    await responderBot(empresa, conversaId, telefone, textoMenu(fluxo));
    return;
  }

  const opcao = fluxo.opcoes.find((o) => String(o.tecla).toLowerCase() === escolha);
  if (!opcao) {
    await responderBot(empresa, conversaId, telefone, `${fluxo.msgInvalida}\n\n${opcoesTexto(fluxo)}`);
    return;
  }

  await responderBot(empresa, conversaId, telefone, opcao.resposta);

  if (opcao.transferir) {
    await executar("UPDATE conversas SET status = 'fila' WHERE id = ?", [conversaId]);
    await salvarMensagem(conversaId, 'Conversa transferida para a fila de atendimento', 'sistema');
  }
}
