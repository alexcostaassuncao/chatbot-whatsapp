// Atendente envia mensagem pelo painel (só dentro da própria empresa).
import { uma, executar } from '@/lib/db';
import { lerSessao, naoAutorizado } from '@/lib/auth';
import { salvarMensagem } from '@/lib/bot';
import { enviarWhatsApp } from '@/lib/whatsapp';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  const sessao = await lerSessao();
  if (!sessao) return naoAutorizado();

  const { conversaId, texto } = await req.json().catch(() => ({}));
  const limpo = String(texto || '').trim();
  if (!limpo) return Response.json({ erro: 'Mensagem vazia.' }, { status: 400 });

  const conversa = await uma(
    `SELECT c.id, c.telefone, e.phone_number_id
       FROM conversas c JOIN empresas e ON e.id = c.empresa_id
      WHERE c.id = ? AND c.empresa_id = ?`,
    [Number(conversaId), sessao.empresaId]
  );
  if (!conversa) return Response.json({ erro: 'Conversa não encontrada.' }, { status: 404 });

  await salvarMensagem(conversa.id, limpo, 'atendente', sessao.nome);
  await executar(
    `UPDATE conversas SET ultima_mensagem = ?, atualizado_em = ?, status = 'atendimento',
            atendente_id = ?, atendente_nome = ? WHERE id = ?`,
    [limpo, Date.now(), sessao.uid, sessao.nome, conversa.id]
  );
  await enviarWhatsApp(conversa.phone_number_id, conversa.telefone, limpo);

  return Response.json({ ok: true });
}
