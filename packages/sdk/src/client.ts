import crypto from "crypto";
import { SDKConfig, LLMMessage, LLMRequestOptions, LLMResponse, LLMStreamResponse, LLMProvider, InferenceLog } from "./types";
import { OpenAIProvider } from "./providers/openai";
import { AnthropicProvider } from "./providers/anthropic";
import { AsyncLogger } from "./logging";
import { BaseProvider } from "./providers/base";

export class LLMClient {
  private config: SDKConfig;
  private logger: AsyncLogger | null = null;
  private providers: Map<LLMProvider, BaseProvider> = new Map();

  constructor(config: SDKConfig) {
    this.config = config;

    // Initialize the logger if an ingestion URL is provided
    if (config.ingestionUrl) {
      this.logger = new AsyncLogger(config.ingestionUrl);
    }

    // Initialize OpenAI provider if API key is present
    const openAIKey = config.apiKeys?.openai || process.env.OPENAI_API_KEY;
    if (openAIKey) {
      this.providers.set("openai", new OpenAIProvider(openAIKey, config.timeout));
    }

    // Initialize Anthropic provider if API key is present
    const anthropicKey = config.apiKeys?.anthropic || process.env.ANTHROPIC_API_KEY;
    if (anthropicKey) {
      this.providers.set("anthropic", new AnthropicProvider(anthropicKey, config.timeout));
    }
  }

  /**
   * Helper to resolve the correct provider instance.
   */
  private getProvider(providerName: LLMProvider): BaseProvider {
    const provider = this.providers.get(providerName);
    if (!provider) {
      throw new Error(`LLM provider '${providerName}' is not configured. Please supply API keys.`);
    }
    return provider;
  }

  /**
   * Helper to ship inference logs in the background without blocking execution.
   */
  private shipLog(
    conversationId: string,
    sessionId: string,
    meta: any,
    reqTimestamp: string,
    resTimestamp: string
  ): void {
    if (!this.logger) return;

    const logItem: InferenceLog = {
      ...meta,
      conversation_id: conversationId,
      session_id: sessionId,
      request_timestamp: reqTimestamp,
      response_timestamp: resTimestamp,
    };

    // Queued asynchronously
    this.logger.log(logItem);
  }

  /**
   * Send a chat request to the LLM provider.
   */
  public async sendMessage(
    messages: LLMMessage[],
    options: LLMRequestOptions = {}
  ): Promise<LLMResponse> {
    const providerName = options.provider || "openai";
    const provider = this.getProvider(providerName);

    const reqTimestamp = new Date().toISOString();
    const conversationId = options.conversationId || crypto.randomUUID();
    const sessionId = options.sessionId || crypto.randomUUID();

    try {
      const result = await provider.call(messages, options);
      const resTimestamp = new Date().toISOString();

      // Ship log asynchronously
      this.shipLog(conversationId, sessionId, result.metadata, reqTimestamp, resTimestamp);

      return result;
    } catch (errorWithMeta: any) {
      const resTimestamp = new Date().toISOString();
      const metadata = errorWithMeta.metadata;
      
      if (metadata) {
        this.shipLog(conversationId, sessionId, metadata, reqTimestamp, resTimestamp);
      }

      throw errorWithMeta.error || errorWithMeta;
    }
  }

  /**
   * Send a chat request and return a streaming response.
   */
  public async sendMessageStream(
    messages: LLMMessage[],
    options: LLMRequestOptions = {}
  ): Promise<LLMStreamResponse> {
    const providerName = options.provider || "openai";
    const provider = this.getProvider(providerName);

    const reqTimestamp = new Date().toISOString();
    const conversationId = options.conversationId || crypto.randomUUID();
    const sessionId = options.sessionId || crypto.randomUUID();

    try {
      const result = await provider.callStream(messages, options);

      // Bind logs to the completion of the metadata promise
      result.metadataPromise
        .then((meta) => {
          const resTimestamp = new Date().toISOString();
          this.shipLog(conversationId, sessionId, meta, reqTimestamp, resTimestamp);
        })
        .catch((errorMeta) => {
          const resTimestamp = new Date().toISOString();
          if (errorMeta && errorMeta.status === "error") {
            this.shipLog(conversationId, sessionId, errorMeta, reqTimestamp, resTimestamp);
          }
        });

      return result;
    } catch (err: any) {
      const resTimestamp = new Date().toISOString();
      const metadata = err.metadata;
      
      if (metadata) {
        this.shipLog(conversationId, sessionId, metadata, reqTimestamp, resTimestamp);
      }

      throw err.error || err;
    }
  }
}

/**
 * Instantiate a new LLM client.
 */
export function createLLMClient(config: SDKConfig): LLMClient {
  return new LLMClient(config);
}
