import crypto from 'node:crypto';
import { db } from '@/database';
import { auditLogs } from '@/database/schema';

export async function recordAuditLog(params: {
  actorUserId?: string | null;
  actorType: 'USER' | 'AGENT_TOOL' | 'SYSTEM';
  action: string;
  resourceType: string;
  resourceId?: string | null;
  metadata?: unknown;
}) {
  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorUserId: params.actorUserId ?? null,
    actorType: params.actorType,
    action: params.action,
    resourceType: params.resourceType,
    resourceId: params.resourceId ?? null,
    metadataJson: params.metadata ? JSON.stringify(params.metadata) : null,
  });
}
