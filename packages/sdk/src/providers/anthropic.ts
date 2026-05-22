import Anthropic from "@anthropic-ai/sdk";
import { BaseProvider } from "./base";
import { LLMMessage, LLMRequestOptions, LLMResponse, LLMStreamResponse, LLMProvider, InferenceMetadata } from "../types";

export class AnthropicProvider extends BaseProvider {
  public readonly name: LLMProvider = "anthropic";
  private client: Anthropic;

  constructor(apiKey: string, timeout?: number) {
    super(apiKey, timeout);
    this.client = new Anthropic({ apiKey: this.apiKey, timeout: this.timeout });
  }

  public async call(messages: LLMMessage[], options: LLMRequestOptions): Promise<LLMResponse> {
    const startTime = Date.now();
    const model = options.model || "claude-3-opus-20240229";
    
    try {
      const systemMessage = messages.find((m) => m.role === "system")?.content;
      const chatMessages = messages
        .filter((m) => m.role !== "system")
        .map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        }));

      const response = await this.client.messages.create({
        model,
        messages: chatMessages,
        system: systemMessage,
        max_tokens: options.maxTokens || 4096,
        temperature: options.temperature,
      });

      const endTime = Date.now();
      const latency = endTime - startTime;
      
      const content = response.content[0]?.type === "text" ? response.content[0].text : "";
      const promptTokens = response.usage.input_tokens;
      const completionTokens = response.usage.output_tokens;
      const totalTokens = promptTokens + completionTokens;

      const metadata: InferenceMetadata = {
        model,
        provider: this.name,
        latency_ms: latency,
        prompt_tokens: promptTokens,
        completion_tokens: completionTokens,
        total_tokens: totalTokens,
        status: "success",
        input_preview: messages[messages.length - 1]?.content || "",
        output_preview: content,
      };

      return {
        response: content,
        metadata,
      };
    } catch (err: any) {
      const endTime = Date.now();
      const latency = endTime - startTime;

      const metadata: InferenceMetadata = {
        model,
        provider: this.name,
        latency_ms: latency,
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        status: "error",
        error_message: err.message || "Unknown Anthropic call error",
        input_preview: messages[messages.length - 1]?.content || "",
      };

      throw {
        error: err,
        metadata,
      };
    }
  }

  public async callStream(messages: LLMMessage[], options: LLMRequestOptions): Promise<LLMStreamResponse> {
    const startTime = Date.now();
    const model = options.model || "claude-3-opus-20240229";
    
    let resolveMetadata: (meta: InferenceMetadata) => void;
    let rejectMetadata: (err: any) => void;
    const metadataPromise = new Promise<InferenceMetadata>((resolve, reject) => {
      resolveMetadata = resolve;
      rejectMetadata = reject;
    });
    // Prevent UnhandledPromiseRejection if stream creation/connection fails before return
    metadataPromise.catch(() => {});

    try {
      const systemMessage = messages.find((m) => m.role === "system")?.content;
      const chatMessages = messages
        .filter((m) => m.role !== "system")
        .map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        }));

      const streamConnection = await this.client.messages.create({
        model,
        messages: chatMessages,
        system: systemMessage,
        max_tokens: options.maxTokens || 4096,
        temperature: options.temperature,
        stream: true,
      });

      const self = this;

      async function* generateTokens() {
        let fullText = "";
        let promptTokens = 0;
        let completionTokens = 0;
        let totalTokens = 0;

        try {
          for await (const event of streamConnection) {
            // Anthropic stream events have usage data at message_start and message_delta
            if (event.type === "message_start") {
              promptTokens = event.message.usage.input_tokens;
            } else if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
              const text = event.delta.text;
              fullText += text;
              yield text;
            } else if (event.type === "message_delta") {
              completionTokens = event.usage.output_tokens;
            }
          }

          const endTime = Date.now();
          const latency = endTime - startTime;
          totalTokens = promptTokens + completionTokens;

          // Estimate fallback if usage counts were missing
          if (totalTokens === 0) {
            const inputCharCount = messages.reduce((acc, m) => acc + m.content.length, 0);
            promptTokens = Math.ceil(inputCharCount / 4);
            completionTokens = Math.ceil(fullText.length / 4);
            totalTokens = promptTokens + completionTokens;
          }

          const metadata: InferenceMetadata = {
            model,
            provider: self.name,
            latency_ms: latency,
            prompt_tokens: promptTokens,
            completion_tokens: completionTokens,
            total_tokens: totalTokens,
            status: "success",
            input_preview: messages[messages.length - 1]?.content || "",
            output_preview: fullText,
          };

          resolveMetadata(metadata);
        } catch (err: any) {
          const endTime = Date.now();
          const latency = endTime - startTime;

          const metadata: InferenceMetadata = {
            model,
            provider: self.name,
            latency_ms: latency,
            prompt_tokens: 0,
            completion_tokens: 0,
            total_tokens: 0,
            status: "error",
            error_message: err.message || "Anthropic stream iteration failed",
            input_preview: messages[messages.length - 1]?.content || "",
          };

          rejectMetadata(metadata);
          throw err;
        }
      }

      return {
        stream: generateTokens(),
        metadataPromise,
      };
    } catch (err: any) {
      const endTime = Date.now();
      const latency = endTime - startTime;

      const metadata: InferenceMetadata = {
        model,
        provider: this.name,
        latency_ms: latency,
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        status: "error",
        error_message: err.message || "Failed to establish Anthropic stream connection",
        input_preview: messages[messages.length - 1]?.content || "",
      };

      rejectMetadata!(metadata);
      throw {
        error: err,
        metadata,
      };
    }
  }
}
