import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { eq, like } from 'drizzle-orm';
import { db } from '@/database';
import { beds, guidelines, followUpTasks, medicationOrders, diagnosticOrders } from '@/database/schema';
import { assertPermission, type Role } from '@/modules/auth/permissions';
import {
  getDashboardStats,
  getEncounterQueue,
  getVitalHistory,
  searchPatients,
} from '@/modules/encounters/service';
import { recordAuditLog } from '@/modules/audit/service';
import crypto from 'node:crypto';

export function createUgdMcpServer(context: { userId: string; role: Role }) {
  const server = new McpServer({ name: 'central-hospital-ugd', version: '1.0.0' });

  server.tool(
    'search_patients',
    'Search authorized patient records by MRN or name',
    { query: z.string().min(2) },
    async ({ query }) => {
      const rows = await searchPatients(context.role, context.userId, query);
      return { content: [{ type: 'text', text: JSON.stringify(rows) }] };
    },
  );

  server.tool(
    'get_patient_queue',
    'Retrieve active emergency department encounters',
    {},
    async () => {
      const rows = await getEncounterQueue(context.role);
      await recordAuditLog({ actorUserId: context.userId, actorType: 'AGENT_TOOL', action: 'MCP:get_patient_queue', resourceType: 'encounter' });
      return { content: [{ type: 'text', text: JSON.stringify(rows.filter((r) => r.status !== 'CLOSED')) }] };
    },
  );

  server.tool(
    'get_bed_availability',
    'Check available emergency treatment beds',
    { zone: z.enum(['RESUS', 'URGENT', 'NON_URGENT', 'OBSERVATION']).optional() },
    async ({ zone }) => {
      assertPermission(context.role, 'encounters:read');
      const rows = zone ? await db.select().from(beds).where(eq(beds.zone, zone)) : await db.select().from(beds);
      await recordAuditLog({ actorUserId: context.userId, actorType: 'AGENT_TOOL', action: 'MCP:get_bed_availability', resourceType: 'bed', metadata: { zone } });
      return { content: [{ type: 'text', text: JSON.stringify(rows) }] };
    },
  );

  server.tool(
    'get_vital_sign_history',
    'Retrieve authorized vital sign history for an encounter',
    { encounterId: z.string().min(1) },
    async ({ encounterId }) => {
      const rows = await getVitalHistory(context.role, encounterId);
      await recordAuditLog({ actorUserId: context.userId, actorType: 'AGENT_TOOL', action: 'MCP:get_vital_sign_history', resourceType: 'encounter', resourceId: encounterId });
      return { content: [{ type: 'text', text: JSON.stringify(rows) }] };
    },
  );

  server.tool(
    'get_medication_orders',
    'Retrieve medication orders for an encounter (read-only)',
    { encounterId: z.string().min(1) },
    async ({ encounterId }) => {
      assertPermission(context.role, 'encounters:read');
      const rows = await db.select().from(medicationOrders).where(eq(medicationOrders.encounterId, encounterId));
      await recordAuditLog({ actorUserId: context.userId, actorType: 'AGENT_TOOL', action: 'MCP:get_medication_orders', resourceType: 'encounter', resourceId: encounterId });
      return { content: [{ type: 'text', text: JSON.stringify(rows) }] };
    },
  );

  server.tool(
    'get_lab_status',
    'Check laboratory and radiology examination status for an encounter',
    { encounterId: z.string().min(1) },
    async ({ encounterId }) => {
      assertPermission(context.role, 'encounters:read');
      const rows = await db.select().from(diagnosticOrders).where(eq(diagnosticOrders.encounterId, encounterId));
      return { content: [{ type: 'text', text: JSON.stringify(rows) }] };
    },
  );

  server.tool(
    'get_emergency_statistics',
    'Retrieve operational emergency department statistics',
    {},
    async () => {
      assertPermission(context.role, 'reports:read');
      const stats = await getDashboardStats(context.role);
      return { content: [{ type: 'text', text: JSON.stringify(stats) }] };
    },
  );

  server.tool(
    'create_follow_up_task',
    'Create an authorized administrative follow-up task',
    {
      encounterId: z.string().min(1),
      assignedRole: z.string().min(2),
      title: z.string().min(3).max(200),
    },
    async ({ encounterId, assignedRole, title }) => {
      assertPermission(context.role, 'encounters:write');
      if (process.env.MCP_ALLOW_MUTATIONS !== 'true') throw new Error('Agent mutations are disabled pending human approval workflow.');
      const id = crypto.randomUUID();
      const [task] = await db
        .insert(followUpTasks)
        .values({ id, encounterId, assignedRole, title, createdById: context.userId })
        .returning();
      await recordAuditLog({ actorUserId: context.userId, actorType: 'AGENT_TOOL', action: 'MCP:create_follow_up_task', resourceType: 'follow_up_task', resourceId: id });
      return { content: [{ type: 'text', text: JSON.stringify(task) }] };
    },
  );

  server.tool(
    'search_guidelines',
    'Search hospital guidelines in the integrated guideline center',
    { query: z.string().min(2) },
    async ({ query }) => {
      assertPermission(context.role, 'encounters:read');
      const rows = await db
        .select({ id: guidelines.id, title: guidelines.title, category: guidelines.category, approvalStatus: guidelines.approvalStatus, version: guidelines.version })
        .from(guidelines)
        .where(like(guidelines.title, `%${query}%`))
        .limit(10);
      return { content: [{ type: 'text', text: JSON.stringify(rows) }] };
    },
  );

  return server;
}
