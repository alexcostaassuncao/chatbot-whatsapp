// Login: a sessão fica num cookie assinado. Dentro dela vai o id da empresa,
// e TODA consulta do painel filtra por esse id. É isso que separa as empresas.
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { createHash } from 'crypto';

const COOKIE = 'sessao';

// Chave que assina o login. Usa SESSION_SECRET se existir; senão, deriva do
// token do Turso (que já é secreto). Com banco local (file:), sem nenhum dos dois, usa uma chave de teste.
function chave() {
  let segredo = process.env.SESSION_SECRET;
  if (!segredo && process.env.TURSO_AUTH_TOKEN) {
    segredo = createHash('sha256').update('sessao:' + process.env.TURSO_AUTH_TOKEN).digest('hex');
  }
  const bancoLocal = !process.env.TURSO_DATABASE_URL || process.env.TURSO_DATABASE_URL.startsWith('file:');
  if (!segredo && bancoLocal) segredo = 'chave-de-teste-local-somente-no-pc';
  if (!segredo || segredo.length < 16) {
    throw new Error('Configure SESSION_SECRET (mínimo 16 caracteres)');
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
