/**
 * AI Chat Builder DP — M6 (Chat Session, reuse existing Conversation + ChatMessage + Workspace).
 */
import { prisma } from "@/lib/prisma";

export async function getChatSession(tenantId: string, userId: string, workspaceId: string) {
  return prisma.aiChatSession.findFirst({
    where: { tenantId, userId, workspaceId, status: "ACTIVE", deletedAt: null },
  });
}

export function getChatSessionTitle(session: { id: string; title: string | null }) {
  return session.title ?? `Chat — ${session.id.slice(-4)}`;
}

export { prisma };
