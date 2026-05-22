import { Request, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { IngestPayloadSchema, InferenceLogInput } from "../schemas/log";
import { redactPII } from "../utils/pii-redaction";

const prisma = new PrismaClient();

/**
 * Processes logs asynchronously in the background.
 * Ensures the target conversation exists (upserts if missing) before adding the log,
 * avoiding foreign key constraint failures.
 */
async function processLogsInBackground(logs: InferenceLogInput[]): Promise<void> {
  for (const log of logs) {
    try {
      // 1. Redact inputs & outputs
      const redactedInput = log.input_preview ? redactPII(log.input_preview) : null;
      const redactedOutput = log.output_preview ? redactPII(log.output_preview) : null;

      // 2. Ensure conversation exists to satisfy FK constraint
      await prisma.conversation.upsert({
        where: { id: log.conversation_id },
        update: {}, // Keep existing fields if already present
        create: {
          id: log.conversation_id,
          title: "Untitled Chat",
        },
      });

      // 3. Write inference log to DB
      await prisma.inferenceLog.upsert({
        where: { sessionId: log.session_id },
        update: {}, // Avoid duplicates if re-sent
        create: {
          conversationId: log.conversation_id,
          sessionId: log.session_id,
          model: log.model,
          provider: log.provider,
          latencyMs: log.latency_ms,
          promptTokens: log.prompt_tokens,
          completionTokens: log.completion_tokens,
          totalTokens: log.total_tokens,
          status: log.status,
          errorMessage: log.error_message || null,
          inputPreview: redactedInput,
          outputPreview: redactedOutput,
          requestTimestamp: new Date(log.request_timestamp),
          responseTimestamp: new Date(log.response_timestamp),
        },
      });
    } catch (err) {
      console.error(`[Ingestion] Failed to process log session_id=${log.session_id}:`, err);
    }
  }
}

/**
 * Handler for POST /ingest
 */
export async function handleIngest(req: Request, res: Response) {
  try {
    const parseResult = IngestPayloadSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        error: "Invalid request payload",
        details: parseResult.error.format(),
      });
    }

    const { logs } = parseResult.data;

    // Return 202 Accepted immediately to release the client thread
    res.status(202).json({
      status: "accepted",
      message: `Enqueued ${logs.length} logs for ingestion`,
    });

    // Process DB insertion asynchronously
    processLogsInBackground(logs).catch((err) => {
      console.error("[Ingestion] Critical background processing failure:", err);
    });
  } catch (error: any) {
    console.error("[Ingestion] Ingest handler top-level crash:", error);
    res.status(500).json({ error: "Internal server error" });
  }
}
