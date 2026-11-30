import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generatePromptForProvider } from "@/lib/prompts/generators";
import { normalizeStructuredContext } from "@/lib/ai/processor";
import { AIProvider, ContextMode } from "@/lib/types";
import { z } from "zod";

const schema = z.object({
  provider: z.enum(["chatgpt", "claude", "gemini", "grok", "other", "universal"]),
  mode: z.enum(["full", "balanced", "compact"]).default("full"),
});

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const shared = await prisma.sharedContext.findUnique({
    where: { token: token },
    include: { context: { select: { title: true, structured: true } } },
  });

  if (!shared) {
    return NextResponse.json({ error: "Shared context not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const structured = normalizeStructuredContext(
    shared.context.structured,
    shared.context.title
  );
  const prompt = generatePromptForProvider(
    parsed.data.provider as AIProvider,
    structured,
    parsed.data.mode as ContextMode
  );

  return NextResponse.json({ prompt });
}
