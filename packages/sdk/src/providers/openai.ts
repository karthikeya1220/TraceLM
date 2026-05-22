import OpenAI from "openai";
import { BaseProvider } from "./base";
import { LLMMessage, LLMRequestOptions, LLMResponse, LLMStreamResponse, LLMProvider, InferenceMetadata } from "../types";

export class OpenAIProvider extends BaseProvider {
  public readonly name: LLMProvider = "openai";
  private client: OpenAI;

  constructor(apiKey: string, timeout?: number) {
    super(apiKey, timeout);
    this.client = new OpenAI({ apiKey: this.apiKey, timeout: this.timeout });
  }

  public async call(messages: LLMMessage[], options: LLMRequestOptions): Promise<LLMResponse> {
    const startTime = Date.now();
    const model = options.model || "gpt-3.5-turbo";
    
    try {
      const response = await this.client.chat.completions.create({
        model,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        temperature: options.temperature,
        max_tokens: options.maxTokens,
      });

      const endTime = Date.now();
      const latency = endTime - startTime;
      const content = response.choices[0]?.message?.content || "";
      
      const promptTokens = response.usage?.prompt_tokens || 0;
      const completionTokens = response.usage?.completion_tokens || 0;
      const totalTokens = response.usage?.total_tokens || 0;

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
        error_message: err.message || "Unknown OpenAI call error",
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
    const model = options.model || "gpt-3.5-turbo";
    
    // We'll resolve the metadata at the end of the stream
    let resolveMetadata: (meta: InferenceMetadata) => void;
    let rejectMetadata: (err: any) => void;
    const metadataPromise = new Promise<InferenceMetadata>((resolve, reject) => {
      resolveMetadata = resolve;
      rejectMetadata = reject;
    });
    // Prevent UnhandledPromiseRejection if stream creation/connection fails before return
    metadataPromise.catch(() => {});

    try {
      const responseStream = await this.client.chat.completions.create({
        model,
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        temperature: options.temperature,
        max_tokens: options.maxTokens,
        stream: true,
        stream_options: { include_usage: true }, // Standard API feature to get token counts at the end
      });

      const self = this;

      async function* generateTokens() {
        let fullText = "";
        let promptTokens = 0;
        let completionTokens = 0;
        let totalTokens = 0;

        try {
          for await (const chunk of responseStream) {
            const token = chunk.choices[0]?.delta?.content || "";
            if (token) {
              fullText += token;
              yield token;
            }
            // Parse token usage if present
            if (chunk.usage) {
              promptTokens = chunk.usage.prompt_tokens;
              completionTokens = chunk.usage.completion_tokens;
              totalTokens = chunk.usage.total_tokens;
            }
          }

          const endTime = Date.now();
          const latency = endTime - startTime;

          // Fallback if token usage wasn't sent in stream
          if (totalTokens === 0) {
            // Rough estimation: 1 token ~= 4 characters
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
            error_message: err.message || "Stream error during token consumption",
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
        error_message: err.message || "Failed to establish OpenAI stream connection",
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
