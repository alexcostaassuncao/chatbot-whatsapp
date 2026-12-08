// Diagnóstico da conexão com o WhatsApp (só funciona com SIMULADOR_ATIVO=true).
// Abrir: /api/whatsapp/diagnostico?waba=ID_DA_CONTA            -> mostra o estado
//        /api/whatsapp/diagnostico?waba=ID_DA_CONTA&assinar=1  -> liga a conta ao app
import { varias } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  if (process.env.SIMULADOR_ATIVO !== 'true') {
    return Response.json({ erro: 'Diagnóstico desligado.' }, { status: 404 });
  }
  const url = new URL(req.url);
  const waba = url.searchParams.get('waba') || process.env.WHATSAPP_WABA_ID || '';
  const token = process.env.WHATSAPP_TOKEN;
  const versao = process.env.WHATSAPP_API_VERSION || 'v22.0';
  const resultado = {
    tokenConfigurado: Boolean(token),
    empresas: await varias('SELECT id, phone_number_id FROM empresas'),
    ultimasChamadasDoWebhook: (await varias('SELECT em, resumo FROM webhook_log ORDER BY id DESC LIMIT 5')).map((l) => ({
      quando: new Date(l.em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
      ...JSON.parse(l.resumo || '{}'),
    })),
  };

  if (token && /^\d+$/.test(waba)) {
    const base = `https://graph.facebook.com/${versao}/${waba}/subscribed_apps`;
    const auth = { Authorization: `Bearer ${token}` };
    if (url.searchParams.get('assinar') === '1') {
      const r = await fetch(base, { method: 'POST', headers: auth });
      resultado.assinar = await r.json().catch(() => ({ status: r.status }));
    }
    const r = await fetch(base, { headers: auth });
    resultado.appsAssinados = await r.json().catch(() => ({ status: r.status }));
  } else if (!/^\d+$/.test(waba)) {
    resultado.aviso = 'Passe ?waba=ID_DA_CONTA_DO_WHATSAPP para verificar a assinatura.';
  }

  return Response.json(resultado);
}
