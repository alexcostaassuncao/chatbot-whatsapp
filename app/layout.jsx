import './globals.css';

export const metadata = {
  title: 'Chatbot WhatsApp — protótipo',
  description: 'Painel de atendimento multiempresa com chatbot',
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
