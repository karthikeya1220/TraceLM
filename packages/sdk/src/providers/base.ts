import { LLMMessage, LLMRequestOptions, LLMResponse, LLMStreamResponse, LLMProvider } from "../types";

export abstract class BaseProvider {
  public abstract readonly name: LLMProvider;
  protected apiKey: string;
  protected timeout: number;

  constructor(apiKey: string, timeout = 30000) {
    this.apiKey = apiKey;
    this.timeout = timeout;
  }

  /**
   * Execute non-streaming completion call.
   */
  public abstract call(
    messages: LLMMessage[],
    options: LLMRequestOptions
  ): Promise<LLMResponse>;

  /**
   * Execute streaming completion call, returning an AsyncIterable stream of tokens
   * and a Promise that resolves to the final performance and usage metadata.
   */
  public abstract callStream(
    messages: LLMMessage[],
    options: LLMRequestOptions
  ): Promise<LLMStreamResponse>;
}
