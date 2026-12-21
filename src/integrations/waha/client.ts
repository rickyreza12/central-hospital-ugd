import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '@/database';
import { whatsappMessages } from '@/database/schema';
import { recordAuditLog } from '@/modules/audit/service';

const APPROVED_TEMPLATES = new Set([
  'REGISTRATION_CONFIRMED',
  'FAMILY_UPDATE_GENERAL',
  'FOLLOW_UP_REMINDER',
  'REFERRAL_ADMIN_NOTICE',
]);

export interface SendTemplateParams {
  recipientPhone: string;
  templateName: string;
  renderedText: string;
  idempotencyKey: string;
  sentByUserId: string;
}

export async function sendApprovedWhatsAppMessage(params: SendTemplateParams) {
  if (!APPROVED_TEMPLATES.has(params.templateName)) {
    throw new Error(`Template "${params.templateName}" is not approved for WhatsApp delivery.`);
  }

  const existing = await db.query.whatsappMessages.findFirst({
    where: eq(whatsappMessages.idempotencyKey, params.idempotencyKey),
  });
  if (existing) return existing;

  const baseUrl = process.env.WAHA_BASE_URL;
  const apiKey = process.env.WAHA_API_KEY;
  const session = process.env.WAHA_SESSION || 'default';
  const id = crypto.randomUUID();

  if (!baseUrl || !apiKey) {
    const [row] = await db
      .insert(whatsappMessages)
      .values({
        id,
        idempotencyKey: params.idempotencyKey,
        recipientPhone: params.recipientPhone,
        templateName: params.templateName,
        payloadJson: JSON.stringify({ text: params.renderedText, mock: true }),
        status: 'MOCK_SENT',
        sentByUserId: params.sentByUserId,
      })
      .returning();

    await recordAuditLog({
      actorUserId: params.sentByUserId,
      actorType: 'USER',
      action: 'WHATSAPP_MOCK_SENT',
      resourceType: 'whatsapp_message',
      resourceId: id,
    });
    return row;
  }

  const res = await fetch(`${baseUrl.replace(/\/$/, '')}/api/sendText`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': apiKey,
    },
    body: JSON.stringify({
      session,
      chatId: `${params.recipientPhone.replace(/\D/g, '')}@c.us`,
      text: params.renderedText,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as { id?: string };
  const status = res.ok ? 'SENT' : 'FAILED';

  const [row] = await db
    .insert(whatsappMessages)
    .values({
      id,
      idempotencyKey: params.idempotencyKey,
      recipientPhone: params.recipientPhone,
      templateName: params.templateName,
      payloadJson: JSON.stringify({ text: params.renderedText }),
      status,
      externalMessageId: data?.id ?? null,
      errorMessage: res.ok ? null : `HTTP ${res.status}`,
      sentByUserId: params.sentByUserId,
    })
    .returning();

  await recordAuditLog({
    actorUserId: params.sentByUserId,
    actorType: 'USER',
    action: `WHATSAPP_${status}`,
    resourceType: 'whatsapp_message',
    resourceId: id,
  });

  return row;
}
