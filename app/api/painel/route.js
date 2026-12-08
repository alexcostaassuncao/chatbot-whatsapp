// Lista as conversas da empresa de quem está logado (e só dela).
import { uma, varias } from '@/lib/db';
import { lerSessao, naoAutorizado } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const sessao = await lerSessao();
  if (!sessao) return naoAutorizado();

  const empresa = await uma('SELECT id, nome, cor FROM empresas WHERE id = ?', [sessao.empresaId]);
  const conversas = await varias(
    `SELECT id, telefone, nome, status, atendente_nome, ultima_mensagem, nao_lidas, atualizado_em
       FROM conversas WHERE empresa_id = ? ORDER BY atualizado_em DESC LIMIT 200`,
    [sessao.empresaId]
  );

  return Response.json({ usuario: { nome: sessao.nome }, empresa, conversas });
}
