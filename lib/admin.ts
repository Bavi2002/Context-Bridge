import { prisma } from "@/lib/prisma";

/**
 * Determines admin status strictly by checking whether the given userId
 * corresponds to the earliest registered user in the database.
 * Zero hardcoded emails are used.
 */
export async function isFirstUserAdmin(userId?: string | null): Promise<boolean> {
  if (!userId) return false;
  const firstUser = await prisma.user.findFirst({
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true },
  });
  return Boolean(firstUser && firstUser.id === userId);
}
