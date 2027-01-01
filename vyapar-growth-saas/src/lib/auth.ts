import crypto from 'node:crypto';

const SECRET = process.env.NEXTAUTH_SECRET || 'vyapar-growth-dev-secret-change-in-prod';

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  role: 'OWNER' | 'STAFF';
  workspaceId: string;
}

export function signSession(payload: SessionPayload): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySession(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expected = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  if (sig !== expected) return null;
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as SessionPayload;
  } catch {
    return null;
  }
}
