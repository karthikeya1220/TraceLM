import { z } from "zod";

export const InferenceLogSchema = z.object({
  model: z.string().min(1, "Model name is required"),
  provider: z.enum(["openai", "anthropic"]),
  latency_ms: z.number().int().nonnegative(),
  prompt_tokens: z.number().int().nonnegative(),
  completion_tokens: z.number().int().nonnegative(),
  total_tokens: z.number().int().nonnegative(),
  status: z.enum(["success", "error", "timeout"]),
  error_message: z.string().optional(),
  input_preview: z.string().optional(),
  output_preview: z.string().optional(),
  conversation_id: z.string().min(1, "Conversation ID is required"),
  session_id: z.string().min(1, "Session ID is required"),
  request_timestamp: z.string().datetime(),
  response_timestamp: z.string().datetime(),
});

export const IngestPayloadSchema = z.object({
  logs: z.array(InferenceLogSchema),
});

export type InferenceLogInput = z.infer<typeof InferenceLogSchema>;
export type IngestPayload = z.infer<typeof IngestPayloadSchema>;
