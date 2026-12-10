import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createContextProcessor, toUserFriendlyAnalysisError } from "@/lib/ai/processor";
import { z } from "zod";

const detectedFileSchema = z.object({
  filename: z.string().min(1).max(300),
  fileType: z.string().max(50).optional(),
  role: z.enum(["user", "assistant"]).optional(),
  note: z.string().max(500).optional(),
});

const analyzeSchema = z.object({
  title: z.string().min(1).max(200),
  sourceAI: z.string().default("unknown"),
  rawText: z.string().min(10).max(500000),
  projectId: z.string().optional(),
  mode: z.enum(["full", "balanced", "compact"]).default("full"),
  detectedFiles: z.array(detectedFileSchema).max(50).optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = analyzeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { title, sourceAI, rawText, projectId, mode, detectedFiles } = parsed.data;

    // Ensure the authenticated user still exists in the database (e.g. after DB reset)
    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true },
    });
    if (!dbUser) {
      return NextResponse.json(
        { error: "Session expired. Please sign in again." },
        { status: 401 }
      );
    }

    let structured;
    let stats;
    try {
      const processor = createContextProcessor();
      ({ structured, stats } = await processor.analyzeConversation(rawText, title, {
        mode,
        detectedFiles,
      }));
    } catch (aiError) {
      console.error("Context AI extraction error:", aiError);
      const friendly = toUserFriendlyAnalysisError(aiError);
      return NextResponse.json(
        { error: friendly.message, code: friendly.code },
        { status: friendly.statusCode }
      );
    }

    const primaryFileName =
      detectedFiles && detectedFiles.length > 0
        ? detectedFiles.map((f) => f.filename).join(", ").slice(0, 250)
        : null;

    // Save conversation
    const conversation = await prisma.conversation.create({
      data: {
        userId: session.user.id,
        projectId: projectId || null,
        rawText,
        sourceAI,
        ...(primaryFileName ? { fileName: primaryFileName } : {}),
      },
    });

    // Save context
    const context = await prisma.context.create({
      data: {
        userId: session.user.id,
        projectId: projectId || null,
        conversationId: conversation.id,
        title: structured.title || title,
        structured: structured as object,
        tokensOriginal: stats.tokensOriginal,
        tokensCompressed: stats.tokensCompressed,
        currentVersion: 1,
      },
    });

    // Create first version snapshot
    await prisma.contextVersion.create({
      data: {
        contextId: context.id,
        version: 1,
        structured: structured as object,
        changeSummary: "Initial analysis",
      },
    });

    return NextResponse.json({
      context: {
        id: context.id,
        title: context.title,
        structured,
        stats,
      },
    });
  } catch (error) {
    console.error("Context analyze DB/request error:", error);
    return NextResponse.json(
      { error: "Could not save analyzed context. Please try again.", code: "DB_ERROR" },
      { status: 500 }
    );
  }
}
