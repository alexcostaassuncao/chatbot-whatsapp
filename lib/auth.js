// Login: a sessão fica num cookie assinado. Dentro dela vai o id da empresa,
// e TODA consulta do painel filtra por esse id. É isso que separa as empresas.
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';

const COOKIE = 'sessao';

function chave() {
  const segredo = process.env.SESSION_SECRET;
  if (!segredo || segredo.length < 16) {
    throw new Error('Configure SESSION_SECRET no .env.local (mínimo 16 caracteres)');
  }
  return new TextEncoder().encode(segredo);
}

export async function criarSessao(usuario) {
  const token = await new SignJWT({
    uid: usuario.id,
    empresaId: usuario.empresa_id,
    nome: usuario.nome,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(chave());

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function lerSessao() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, chave());
    return payload;
  } catch {
    return null;
  }
}

export async function encerrarSessao() {
  (await cookies()).delete(COOKIE);
}

export const naoAutorizado = () => Response.json({ erro: 'Faça login novamente.' }, { status: 401 });
