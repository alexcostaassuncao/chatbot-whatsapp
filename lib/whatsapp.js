// Envia mensagem pela API oficial do WhatsApp (Cloud API da Meta).
// Se não houver token, ou o número for de teste ("teste-..."), não envia nada:
// a mensagem fica só no banco e aparece no simulador.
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
      to: para,
      type: 'text',
      text: { body: texto },
    }),
  });
  if (!resposta.ok) {
    console.error('Erro ao enviar pelo WhatsApp', resposta.status, await resposta.text());
  }
  return { simulado: false, ok: resposta.ok };
}
