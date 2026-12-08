'use client';
import { useEffect, useRef, useState } from 'react';

const horaMs = (ms) =>
  ms ? new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';

export default function Simulador() {
  const [empresas, setEmpresas] = useState([]);
  const [empresaId, setEmpresaId] = useState('');
  const [telefone, setTelefone] = useState('5548999990001');
  const [nome, setNome] = useState('Cliente Teste');
  const [conectado, setConectado] = useState(false);
  const [mensagens, setMensagens] = useState([]);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const fimRef = useRef(null);

  useEffect(() => {
    fetch('/api/simulador')
      .then((r) => r.json())
      .then((j) => {
        if (j.erro) return setErro(j.erro);
        setEmpresas(j.empresas || []);
        if (j.empresas?.[0]) setEmpresaId(j.empresas[0].id);
      })
      .catch(() => setErro('Não foi possível carregar as empresas.'));
  }, []);

  // Busca as mensagens a cada 1,5 s (o simulador não usa login)
  useEffect(() => {
    if (!conectado) return;
    const carregar = () =>
      fetch(`/api/simulador?empresaId=${empresaId}&telefone=${telefone}`)
        .then((r) => r.json())
        .then((j) => j.mensagens && setMensagens(j.mensagens))
        .catch(() => {});
    carregar();
    const id = setInterval(carregar, 1500);
    return () => clearInterval(id);
  }, [conectado, empresaId, telefone]);

  useEffect(() => {
    fimRef.current?.scrollIntoView({ block: 'end' });
  }, [mensagens]);

  function conectar(e) {
    e.preventDefault();
    if (!empresaId) return setErro('Escolha uma empresa.');
    if (!/^\d{8,20}$/.test(telefone)) return setErro('Telefone só com números, com DDI e DDD.');
    setErro('');
    setMensagens([]);
    setConectado(true);
  }

  async function enviar(e) {
    e.preventDefault();
    const t = texto.trim();
    if (!t) return;
    setTexto('');
    const r = await fetch('/api/simulador', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ empresaId, telefone, nome, texto: t }),
    });
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      setErro(j.erro || 'Erro ao enviar.');
    }
  }

  const empresa = empresas.find((e) => e.id === empresaId);

  return (
    <main className="simulador">
      <form className="cartao config" onSubmit={conectar}>
        <h2>Simulador de cliente</h2>
        <p className="suave pequeno">Faz o papel do WhatsApp de um cliente. Mude o telefone para simular outra pessoa.</p>
        <label>Empresa</label>
        <select value={empresaId} onChange={(e) => { setEmpresaId(e.target.value); setConectado(false); }}>
          {empresas.map((e) => (
            <option key={e.id} value={e.id}>{e.nome}</option>
          ))}
        </select>
        <label>Telefone do cliente</label>
        <input value={telefone} onChange={(e) => { setTelefone(e.target.value.replace(/\D/g, '')); setConectado(false); }} />
        <label>Nome do cliente</label>
        <input value={nome} onChange={(e) => setNome(e.target.value)} />
        {erro && <p className="erro">{erro}</p>}
        <button className="botao primario" style={{ width: '100%', marginTop: 16 }}>
          {conectado ? 'Recarregar conversa' : 'Abrir conversa'}
        </button>
      </form>

      <div className="celular">
        <div className="celular-topo" style={{ background: empresa?.cor || '#075E54' }}>
          <strong>{empresa?.nome || 'Empresa'}</strong>
          <span className="pequeno">online</span>
        </div>
        <div className="celular-chat">
          {!conectado && <p className="vazio">Clique em “Abrir conversa” e mande um “oi”.</p>}
          {mensagens.filter((m) => m.origem !== 'sistema').map((m) => (
            <div key={m.id} className={`bolha ${m.origem === 'cliente' ? 'minha' : ''}`}>
              {m.origem === 'atendente' && <div className="autor">{m.autor_nome}</div>}
              <div className="msg-texto">{m.texto}</div>
              <div className="msg-meta">{horaMs(m.criado_em)}</div>
            </div>
          ))}
          <div ref={fimRef} />
        </div>
        <form className="celular-caixa" onSubmit={enviar}>
          <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Mensagem" disabled={!conectado} />
          <button className="botao primario" disabled={!conectado}>Enviar</button>
        </form>
      </div>
    </main>
  );
}
