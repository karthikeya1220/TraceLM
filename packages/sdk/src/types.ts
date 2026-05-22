export type LLMProvider = "openai" | "anthropic";

export interface LLMMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface LLMRequestOptions {
  provider?: LLMProvider;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
  conversationId?: string;
  sessionId?: string;
}

export interface InferenceMetadata {
  model: string;
  provider: LLMProvider;
  latency_ms: number;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  status: "success" | "error" | "timeout";
  error_message?: string;
  input_preview?: string;
  output_preview?: string;
}

export interface InferenceLog extends InferenceMetadata {
  conversation_id: string;
  session_id: string;
  request_timestamp: string;
  response_timestamp: string;
}

export interface LLMResponse {
  response: string;
  metadata: InferenceMetadata;
}

export interface LLMStreamResponse {
  stream: AsyncIterable<string>;
  metadataPromise: Promise<InferenceMetadata>;
}

export interface SDKConfig {
  ingestionUrl?: string;
  apiKeys?: {
    openai?: string;
    anthropic?: string;
  };
  timeout?: number;
}
