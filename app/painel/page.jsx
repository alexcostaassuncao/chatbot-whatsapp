'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

const STATUS = {
  bot: { rotulo: 'No bot', classe: 'st-bot' },
  fila: { rotulo: 'Aguardando humano', classe: 'st-fila' },
  atendimento: { rotulo: 'Em atendimento', classe: 'st-atend' },
  finalizada: { rotulo: 'Finalizada', classe: 'st-fim' },
};

const FILTROS = [
  ['todas', 'Todas'],
  ['fila', 'Fila'],
  ['atendimento', 'Atendendo'],
  ['bot', 'No bot'],
  ['finalizada', 'Finalizadas'],
];

const ATUALIZAR_A_CADA = 2000; // ms

const iniciais = (nome = '') =>
  nome.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?';

const hora = (ms) =>
  ms ? new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';

export default function Painel() {
  const router = useRouter();
  const [dados, setDados] = useState(null); // { usuario, empresa, conversas }
  const [filtro, setFiltro] = useState('todas');
  const [selId, setSelId] = useState(null);
  const [mensagens, setMensagens] = useState([]);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const fimRef = useRef(null);
  const qtdMsgs = useRef(0);

  const carregar = useCallback(async () => {
    const r = await fetch('/api/painel', { cache: 'no-store' }).catch(() => null);
    if (r?.status === 401) {
      router.replace('/login');
      return;
    }
    if (r?.ok) setDados(await r.json());

    if (selId) {
      const m = await fetch(`/api/painel/conversa?id=${selId}`, { cache: 'no-store' }).catch(() => null);
      if (m?.ok) setMensagens((await m.json()).mensagens);
    }
  }, [router, selId]);

  // Busca novidades a cada 2 segundos
  useEffect(() => {
    carregar();
    const id = setInterval(carregar, ATUALIZAR_A_CADA);
    return () => clearInterval(id);
  }, [carregar]);

  useEffect(() => {
    if (mensagens.length !== qtdMsgs.current) {
      qtdMsgs.current = mensagens.length;
      fimRef.current?.scrollIntoView({ block: 'end' });
    }
  }, [mensagens]);

  function abrir(id) {
    setSelId(id);
    setMensagens([]);
    qtdMsgs.current = 0;
  }

  async function mudarStatus(status) {
    const r = await fetch('/api/painel/conversa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: selId, status }),
    });
    if (!r.ok) setErro((await r.json().catch(() => ({}))).erro || 'Erro ao mudar status.');
    carregar();
  }

  async function enviar(e) {
    e.preventDefault();
    const t = texto.trim();
    if (!t || !selId) return;
    setTexto('');
    setErro('');
    const r = await fetch('/api/enviar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ conversaId: selId, texto: t }),
    });
    if (!r.ok) {
      setErro((await r.json().catch(() => ({}))).erro || 'Não foi possível enviar.');
      setTexto(t);
    }
    carregar();
  }

  async function sair() {
    await fetch('/api/logout', { method: 'POST' });
    router.replace('/login');
  }

  if (!dados) {
    return <main className="centro"><p className="suave">Carregando…</p></main>;
  }

  const { usuario, empresa, conversas } = dados;
  const sel = conversas.find((c) => c.id === selId);
  const lista = filtro === 'todas' ? conversas : conversas.filter((c) => c.status === filtro);
  const naFila = conversas.filter((c) => c.status === 'fila').length;

  return (
    <div className="painel" style={{ '--cor-empresa': empresa?.cor || '#378ADD' }}>
      <header className="topo">
        <div className="marca">
          <span className="ponto" />
          <strong>{empresa?.nome}</strong>
          {naFila > 0 && <span className="tag st-fila">{naFila} na fila</span>}
        </div>
        <div className="marca">
          <span className="suave">{usuario.nome}</span>
          <button className="botao" onClick={sair}>Sair</button>
        </div>
      </header>

      {erro && <div className="faixa-erro">{erro}</div>}

      <div className="colunas">
        <aside className="lista">
          <div className="filtros">
            {FILTROS.map(([id, rotulo]) => (
              <button key={id} className={`filtro ${filtro === id ? 'ativo' : ''}`} onClick={() => setFiltro(id)}>
                {rotulo}
              </button>
            ))}
          </div>
          <div className="rolagem">
            {lista.length === 0 && <p className="vazio">Nenhuma conversa aqui.</p>}
            {lista.map((c) => (
              <button key={c.id} className={`item ${c.id === selId ? 'selecionado' : ''}`} onClick={() => abrir(c.id)}>
                <span className="avatar">{iniciais(c.nome)}</span>
                <span className="item-corpo">
                  <span className="item-linha">
                    <strong>{c.nome}</strong>
                    <span className="hora">{hora(c.atualizado_em)}</span>
                  </span>
                  <span className="previa">{c.ultima_mensagem}</span>
                  <span className="item-linha">
                    <span className={`tag ${STATUS[c.status]?.classe}`}>
                      {c.status === 'atendimento' && c.atendente_nome ? `Com ${c.atendente_nome}` : STATUS[c.status]?.rotulo}
                    </span>
                    {c.nao_lidas > 0 && c.id !== selId && <span className="badge">{c.nao_lidas}</span>}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </aside>

        <section className="conversa">
          {!sel ? (
            <div className="centro suave">Selecione uma conversa</div>
          ) : (
            <>
              <div className="conversa-topo">
                <div>
                  <strong>{sel.nome}</strong>
                  <div className="suave pequeno">+{sel.telefone}</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {sel.status !== 'atendimento' && (
                    <button className="botao primario" onClick={() => mudarStatus('atendimento')}>Assumir conversa</button>
                  )}
                  {sel.status !== 'bot' && sel.status !== 'finalizada' && (
                    <button className="botao" onClick={() => mudarStatus('bot')}>Devolver ao bot</button>
                  )}
                  {sel.status !== 'finalizada' && (
                    <button className="botao" onClick={() => mudarStatus('finalizada')}>Finalizar</button>
                  )}
                </div>
              </div>

              <div className="mensagens">
                {mensagens.map((m) =>
                  m.origem === 'sistema' ? (
                    <div key={m.id} className="msg-sistema">{m.texto}</div>
                  ) : (
                    <div key={m.id} className={`msg msg-${m.origem}`}>
                      <div className="msg-texto">{m.texto}</div>
                      <div className="msg-meta">
                        {m.origem === 'bot' ? 'Bot' : m.origem === 'atendente' ? m.autor_nome : 'Cliente'} · {hora(m.criado_em)}
                      </div>
                    </div>
                  )
                )}
                <div ref={fimRef} />
              </div>

              <form className="caixa" onSubmit={enviar}>
                <input
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  placeholder={sel.status === 'bot' ? 'Enviar mensagem assume a conversa' : 'Digite uma mensagem'}
                />
                <button className="botao primario">Enviar</button>
              </form>
            </>
          )}
        </section>

        <aside className="contato">
          {sel && (
            <>
              <span className="avatar grande">{iniciais(sel.nome)}</span>
              <strong>{sel.nome}</strong>
              <span className="suave pequeno">+{sel.telefone}</span>
              <div className="campo">
                <span className="rotulo">Status</span>
                <span className={`tag ${STATUS[sel.status]?.classe}`}>{STATUS[sel.status]?.rotulo}</span>
              </div>
              <div className="campo">
                <span className="rotulo">Responsável</span>
                <span>{sel.atendente_nome || 'Ninguém ainda'}</span>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
