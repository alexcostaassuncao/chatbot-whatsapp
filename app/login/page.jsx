'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function entrar(e) {
    e.preventDefault();
    setErro('');
    if (!email || !senha) {
      setErro('Preencha e-mail e senha.');
      return;
    }
    setCarregando(true);
    const r = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, senha }),
    }).catch(() => null);
    if (r?.ok) {
      router.push('/painel');
      return;
    }
    const j = await r?.json().catch(() => ({}));
    setErro(j?.erro || 'Não foi possível entrar.');
    setCarregando(false);
  }

  return (
    <main className="centro">
      <form className="cartao" style={{ width: 360 }} onSubmit={entrar}>
        <h1>Entrar</h1>
        <p className="suave">Use o login da sua empresa.</p>
        <label>E-mail</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="marcelo@teste.com" />
        <label>Senha</label>
        <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        {erro && <p className="erro">{erro}</p>}
        <button className="botao primario" style={{ width: '100%', marginTop: 16 }} disabled={carregando}>
          {carregando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}
