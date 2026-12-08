import Link from 'next/link';

export default function Inicio() {
  return (
    <main className="centro">
      <div className="cartao" style={{ maxWidth: 420 }}>
        <h1>Chatbot WhatsApp</h1>
        <p className="suave">Protótipo multiempresa. Abra o painel e o simulador em abas separadas.</p>
        <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
          <Link className="botao primario" href="/login">Entrar no painel</Link>
          <Link className="botao" href="/simulador">Abrir simulador</Link>
        </div>
      </div>
    </main>
  );
}
