import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { normalizeStructuredContext } from "@/lib/ai/processor";
import SharedContextClient from "./SharedContextClient";

interface Props { params: Promise<{ token: string }> }

export default async function SharedContextPage({ params }: Props) {
  const { token } = await params;
  const shared = await prisma.sharedContext.findUnique({
    where: { token },
    include: {
      context: {
        select: {
          id: true, title: true, structured: true,
          tokensOriginal: true, tokensCompressed: true, updatedAt: true,
          conversation: { select: { sourceAI: true } },
        },
      },
    },
  });

  if (!shared) notFound();

  // Increment view count
  await prisma.sharedContext.update({
    where: { token },
    data: { viewCount: { increment: 1 } },
  });

  const ctx = shared.context;

  return (
    <SharedContextClient
      context={{
        id: ctx.id,
        title: ctx.title,
        structured: normalizeStructuredContext(ctx.structured, ctx.title),
        tokensOriginal: ctx.tokensOriginal,
        tokensCompressed: ctx.tokensCompressed,
        sourceAI: ctx.conversation?.sourceAI || "unknown",
        token,
      }}
    />
  );
}
