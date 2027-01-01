import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { signSession, verifySession } from '@/lib/auth';

interface StoredUser {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: 'OWNER' | 'STAFF';
  workspaceId: string;
}

const users = new Map<string, StoredUser>();

export async function GET(req: NextRequest) {
  const token = req.cookies.get('vg_session')?.value;
  const session = verifySession(token);
  if (!session) return NextResponse.json({ user: null }, { status: 200 });
  return NextResponse.json({ user: session });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { action, email, password, name, role } = body as {
    action: 'signup' | 'login' | 'logout';
    email?: string;
    password?: string;
    name?: string;
    role?: 'OWNER' | 'STAFF';
  };

  if (action === 'logout') {
    const res = NextResponse.json({ ok: true });
    res.cookies.delete('vg_session');
    return res;
  }

  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (action === 'signup') {
    if (users.has(normalizedEmail)) {
      return NextResponse.json({ error: 'Account already exists' }, { status: 409 });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user: StoredUser = {
      id: `usr_${Date.now()}`,
      email: normalizedEmail,
      name: name?.trim() || normalizedEmail.split('@')[0],
      passwordHash,
      role: role === 'STAFF' ? 'STAFF' : 'OWNER',
      workspaceId: `ws_${Date.now()}`,
    };
    users.set(normalizedEmail, user);
    const token = signSession({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      workspaceId: user.workspaceId,
    });
    const res = NextResponse.json({ ok: true, user: { email: user.email, name: user.name, role: user.role } });
    res.cookies.set('vg_session', token, { httpOnly: true, sameSite: 'lax', path: '/' });
    return res;
  }

  if (action === 'login') {
    const user = users.get(normalizedEmail);
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }
    const token = signSession({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      workspaceId: user.workspaceId,
    });
    const res = NextResponse.json({ ok: true, user: { email: user.email, name: user.name, role: user.role } });
    res.cookies.set('vg_session', token, { httpOnly: true, sameSite: 'lax', path: '/' });
    return res;
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
