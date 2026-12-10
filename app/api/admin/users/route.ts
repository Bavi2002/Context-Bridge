import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { isFirstUserAdmin } from "@/lib/admin";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isAdmin = await isFirstUserAdmin(session.user.id);
  if (!isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      createdAt: true,
      _count: {
        select: {
          contexts: true,
          projects: true,
          sharedContexts: true,
        },
      },
    },
  });

  const firstUserId = users[0]?.id ?? null;

  return NextResponse.json({
    users: users.map((u) => ({
      ...u,
      isAdmin: u.id === firstUserId,
    })),
  });
}
