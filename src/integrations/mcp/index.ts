import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createUgdMcpServer } from './server';
import { db } from '@/database';
import { users } from '@/database/schema';
import { eq } from 'drizzle-orm';

async function main() {
  const actorId = process.env.MCP_ACTOR_USER_ID;
  if (process.env.MCP_ENABLED !== 'true' || !actorId) throw new Error('MCP is disabled; configure an explicit trusted local actor.');
  const actor = await db.query.users.findFirst({ where: eq(users.id, actorId) });
  if (!actor?.isActive) throw new Error('MCP actor is inactive or missing.');
  const server = createUgdMcpServer({ userId: actor.id, role: actor.role });
  await server.connect(new StdioServerTransport());
}
main().catch(err => { console.error(err); process.exit(1); });
