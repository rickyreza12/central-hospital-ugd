import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { eq, gt, and } from 'drizzle-orm';
import { db } from '@/database';
import { sessions, users, auditLogs } from '@/database/schema';
import type { Role } from './permissions';

const SESSION_COOKIE = 'ch_ugd_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function loginWithPassword(email: string, password: string) {
  const user = await db.query.users.findFirst({ where: eq(users.email, email.toLowerCase().trim()) });
  if (!user || !user.isActive) return null;

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return null;

  const rawToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(sessions).values({
    id: crypto.randomUUID(),
    userId: user.id,
    tokenHash: hashToken(rawToken),
    expiresAt,
  });

  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: user.id,
    actorType: 'USER',
    action: 'AUTH_LOGIN',
    resourceType: 'session',
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiresAt,
  });

  return { id: user.id, email: user.email, fullName: user.fullName, role: user.role as Role };
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE)?.value;
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const rows = await db
    .select({
      userId: users.id,
      email: users.email,
      fullName: users.fullName,
      role: users.role,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date()), eq(users.isActive, true)))
    .limit(1);

  return rows[0] ? { ...rows[0], role: rows[0].role as Role } : null;
}

export async function logoutSession() {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE)?.value;
  if (rawToken) {
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(rawToken)));
  }
  cookieStore.delete(SESSION_COOKIE);
}
