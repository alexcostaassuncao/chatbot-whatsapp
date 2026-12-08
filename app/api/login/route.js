import bcrypt from 'bcryptjs';
import { uma } from '@/lib/db';
import { criarSessao } from '@/lib/auth';

export const runtime = 'nodejs';

export async function POST(req) {
  const { email, senha } = await req.json().catch(() => ({}));
  if (!email || !senha) {
    return Response.json({ erro: 'Preencha e-mail e senha.' }, { status: 400 });
  }
  const usuario = await uma('SELECT * FROM usuarios WHERE email = ?', [String(email).trim().toLowerCase()]);
  if (!usuario || !(await bcrypt.compare(String(senha), usuario.senha_hash))) {
    return Response.json({ erro: 'E-mail ou senha incorretos.' }, { status: 401 });
  }
  await criarSessao(usuario);
  return Response.json({ ok: true });
}
