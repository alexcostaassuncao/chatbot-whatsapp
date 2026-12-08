// Envia mensagem pela API oficial do WhatsApp (Cloud API da Meta).
// Se não houver token, ou o número for de teste ("teste-..."), não envia nada:
// a mensagem fica só no banco e aparece no simulador.
// A Meta entrega celulares do Brasil sem o 9 (ex.: 55 48 8867-8489).
// Para responder, o número precisa voltar a ter o 9 (55 48 98867-8489).
export function normalizarTelefone(numero) {
  const n = String(numero).replace(/\D/g, '');
  if (n.startsWith('55') && n.length === 12 && /[6-9]/.test(n[4])) {
    return n.slice(0, 4) + '9' + n.slice(4);
  }
  return n;
}

export async function enviarWhatsApp(phoneNumberId, para, texto) {
  const token = process.env.WHATSAPP_TOKEN;
  if (!token || !phoneNumberId || phoneNumberId.startsWith('teste-')) {
    return { simulado: true };
  }
  const versao = process.env.WHATSAPP_API_VERSION || 'v22.0';
  const resposta = await fetch(`https://graph.facebook.com/${versao}/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: normalizarTelefone(para),
      type: 'text',
      text: { body: texto },
    }),
  });
  if (!resposta.ok) {
    console.error('Erro ao enviar pelo WhatsApp', resposta.status, await resposta.text());
  }
  return { simulado: false, ok: resposta.ok };
}
