// Mensagens de uma conversa e mudança de status (assumir, devolver ao bot, finalizar).
// Sempre confere se a conversa é da empresa de quem está logado.
import { uma, varias, executar } from '@/lib/db';
import { lerSessao, naoAutorizado } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const STATUS = ['bot', 'fila', 'atendimento', 'finalizada'];
const naoEncontrada = () => Response.json({ erro: 'Conversa não encontrada.' }, { status: 404 });

export async function GET(req) {
  const sessao = await lerSessao();
  if (!sessao) return naoAutorizado();

  const id = Number(new URL(req.url).searchParams.get('id'));
  const conversa = await uma('SELECT id FROM conversas WHERE id = ? AND empresa_id = ?', [id, sessao.empresaId]);
  if (!conversa) return naoEncontrada();

  await executar('UPDATE conversas SET nao_lidas = 0 WHERE id = ?', [id]);
  const mensagens = await varias(
    'SELECT id, texto, origem, autor_nome, criado_em FROM mensagens WHERE conversa_id = ? ORDER BY id',
    [id]
  );
  return Response.json({ mensagens });
}

export async function POST(req) {
  const sessao = await lerSessao();
  if (!sessao) return naoAutorizado();

  const { id, status } = await req.json().catch(() => ({}));
  if (!STATUS.includes(status)) {
    return Response.json({ erro: 'Status inválido.' }, { status: 400 });
  }
  const assumir = status === 'atendimento';
  const r = await executar(
    `UPDATE conversas SET status = ?, atendente_id = ?, atendente_nome = ?
      WHERE id = ? AND empresa_id = ?`,
    [status, assumir ? sessao.uid : null, assumir ? sessao.nome : null, Number(id), sessao.empresaId]
  );
  if (!r.rowsAffected) return naoEncontrada();
  return Response.json({ ok: true });
}
