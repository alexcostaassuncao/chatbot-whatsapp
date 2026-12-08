export const metadata = { title: 'Política de Privacidade — Chatbot WhatsApp' };

export default function Privacidade() {
  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '40px 24px', lineHeight: 1.7 }}>
      <h1>Política de Privacidade</h1>
      <p className="suave">Última atualização: 8 de dezembro de 2026</p>

      <h2>Quem somos</h2>
      <p>
        Este é um sistema de atendimento por WhatsApp operado por Alex da Costa de Assunção (Içara, SC, Brasil),
        usado por empresas para responder seus clientes por meio de um assistente automático (chatbot) e de atendentes humanos.
      </p>

      <h2>Quais dados coletamos</h2>
      <ul>
        <li>Número de telefone e nome de perfil do WhatsApp de quem envia mensagem para uma empresa atendida pelo sistema.</li>
        <li>O conteúdo das mensagens trocadas com a empresa.</li>
        <li>Data e hora das mensagens.</li>
        <li>Nome e e-mail dos atendentes das empresas que usam o painel.</li>
      </ul>

      <h2>Para que usamos</h2>
      <p>
        Os dados são usados apenas para responder às mensagens, organizar o atendimento da empresa com quem você conversou
        e manter o histórico dessa conversa. Não vendemos dados e não os usamos para publicidade.
      </p>

      <h2>Com quem compartilhamos</h2>
      <p>
        As mensagens trafegam pela Plataforma do WhatsApp Business (Meta). Os dados ficam armazenados em provedores de
        infraestrutura (Vercel e Turso). Cada empresa vê somente as conversas dos próprios clientes.
      </p>

      <h2>Por quanto tempo guardamos</h2>
      <p>Enquanto a empresa usar o sistema, ou até que a exclusão seja solicitada.</p>

      <h2>Seus direitos (LGPD)</h2>
      <p>
        Você pode pedir acesso, correção ou exclusão dos seus dados a qualquer momento. Para excluir seus dados,
        envie a palavra <strong>EXCLUIR</strong> para a empresa no WhatsApp ou escreva para o e-mail abaixo.
      </p>

      <h2>Contato</h2>
      <p>alex.costadeassuncao@gmail.com</p>
    </main>
  );
}
