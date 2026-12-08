// Simulador: finge ser o WhatsApp de um cliente, para testar sem a Meta.
// Só funciona com SIMULADOR_ATIVO=true. Desligue em produção.
import { uma, varias } from '@/lib/db';
import { receberMensagem, TELEFONE_VALIDO } from '@/lib/bot';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const desligado = () => process.env.SIMULADOR_ATIVO !== 'true';
const naoEncontrado = () => Response.json({ erro: 'Simulador desligado.' }, { status: 404 });

export async function GET(req) {
  if (desligado()) return naoEncontrado();
  const url = new URL(req.url);
  const empresaId = url.searchParams.get('empresaId');
  const telefone = url.searchParams.get('telefone');

  if (!empresaId) {
    return Response.json({ empresas: await varias('SELECT id, nome, cor FROM empresas ORDER BY nome') });
  }
  if (!TELEFONE_VALIDO.test(String(telefone || ''))) {
    return Response.json({ erro: 'Telefone inválido.' }, { status: 400 });
  }

  const conversa = await uma('SELECT id FROM conversas WHERE empresa_id = ? AND telefone = ?', [empresaId, telefone]);
  const mensagens = conversa
    ? await varias(
        'SELECT id, texto, origem, autor_nome, criado_em FROM mensagens WHERE conversa_id = ? ORDER BY id',
        [conversa.id]
      )
    : [];
  return Response.json({ mensagens });
}

export async function POST(req) {
  if (desligado()) return naoEncontrado();
  const { empresaId, telefone, nome, texto } = await req.json().catch(() => ({}));
  if (!empresaId || !TELEFONE_VALIDO.test(String(telefone || '')) || !String(texto || '').trim()) {
    return Response.json({ erro: 'Dados inválidos.' }, { status: 400 });
  }
  try {
    await receberMensagem({ empresaId, telefone, nome, texto: String(texto).trim() });
  } catch (erro) {
    return Response.json({ erro: erro.message }, { status: 400 });
  }
  return Response.json({ ok: true });
}
