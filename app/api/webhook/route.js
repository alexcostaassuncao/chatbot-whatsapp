// Webhook da Meta: recebe as mensagens do WhatsApp real.
// Um único webhook atende todas as empresas: o phone_number_id diz de quem é.
import crypto from 'crypto';
import { uma, executar } from '@/lib/db';
import { receberMensagem } from '@/lib/bot';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Verificação feita pela Meta quando você cadastra o webhook
export async function GET(req) {
  const url = new URL(req.url);
  const modo = url.searchParams.get('hub.mode');
  const token = url.searchParams.get('hub.verify_token');
  // Senha de verificação: a da variável, ou a padrão de teste
  const esperado = process.env.WHATSAPP_VERIFY_TOKEN || 'chatbot-teste-2026';
  if (modo === 'subscribe' && token && token === esperado) {
    return new Response(url.searchParams.get('hub.challenge'), { status: 200 });
  }
  return new Response('Proibido', { status: 403 });
}

function assinaturaValida(req, bruto) {
  const segredo = process.env.WHATSAPP_APP_SECRET;
  if (!segredo) return true; // sem segredo configurado, não confere (só para teste)
  const recebida = req.headers.get('x-hub-signature-256') || '';
  const esperada = 'sha256=' + crypto.createHmac('sha256', segredo).update(bruto).digest('hex');
  return (
    recebida.length === esperada.length &&
    crypto.timingSafeEqual(Buffer.from(recebida), Buffer.from(esperada))
  );
}

function extrairTexto(msg) {
  if (msg.type === 'text') return msg.text?.body || '';
  if (msg.type === 'interactive') {
    return msg.interactive?.button_reply?.title || msg.interactive?.list_reply?.title || '';
  }
  if (msg.type === 'button') return msg.button?.text || '';
  return `[${msg.type}]`;
}

export async function POST(req) {
  const bruto = await req.text();
  if (!assinaturaValida(req, bruto)) {
    return new Response('Assinatura inválida', { status: 401 });
  }

  let corpo;
  try {
    corpo = JSON.parse(bruto);
  } catch {
    return new Response('ok');
  }

  // Guarda um resumo de cada chamada (para o diagnóstico)
  try {
    const v = corpo.entry?.[0]?.changes?.[0];
    const resumo = JSON.stringify({ campo: v?.field, numero: v?.value?.metadata?.phone_number_id, msgs: v?.value?.messages?.length || 0, status: v?.value?.statuses?.[0]?.status, erro: v?.value?.statuses?.[0]?.errors?.[0]?.title });
    await executar('INSERT INTO webhook_log (em, resumo) VALUES (?, ?)', [Date.now(), resumo]);
  } catch {}

  try {
    for (const entrada of corpo.entry || []) {
      for (const mudanca of entrada.changes || []) {
        const valor = mudanca.value;
        if (!valor?.messages?.length) continue;

        const phoneNumberId = valor.metadata?.phone_number_id;
        const empresa = await uma('SELECT id FROM empresas WHERE phone_number_id = ?', [String(phoneNumberId)]);
        if (!empresa) {
          console.warn('Número sem empresa cadastrada:', phoneNumberId);
          continue;
        }
        const empresaId = empresa.id;

        const nomes = Object.fromEntries(
          (valor.contacts || []).map((c) => [c.wa_id, c.profile?.name])
        );

        for (const msg of valor.messages) {
          // A Meta às vezes reenvia a mesma mensagem: ignora repetidas
          try {
            await executar('INSERT INTO processadas (msg_id, em) VALUES (?, ?)', [msg.id, Date.now()]);
          } catch {
            continue;
          }
          await receberMensagem({
            empresaId,
            telefone: msg.from,
            nome: nomes[msg.from],
            texto: extrairTexto(msg),
          });
        }
      }
    }
  } catch (erro) {
    console.error('Erro no webhook', erro);
  }

  // Sempre responde 200 rápido, senão a Meta fica reenviando
  return new Response('ok');
}
