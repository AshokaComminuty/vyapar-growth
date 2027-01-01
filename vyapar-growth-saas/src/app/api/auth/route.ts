import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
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

const USERS_FILE = path.join(process.cwd(), '.vg_users.json');

function loadUsers(): Map<string, StoredUser> {
  try {
    if (!fs.existsSync(USERS_FILE)) return new Map();
    const raw = fs.readFileSync(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, StoredUser>;
    return new Map(Object.entries(parsed));
  } catch {
    return new Map();
  }
}

function saveUsers(users: Map<string, StoredUser>): void {
  fs.writeFileSync(USERS_FILE, JSON.stringify(Object.fromEntries(users), null, 2), 'utf8');
}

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

  const users = loadUsers();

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
    saveUsers(users);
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
