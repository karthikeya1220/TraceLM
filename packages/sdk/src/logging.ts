import { InferenceLog } from "./types";

export class AsyncLogger {
  private queue: InferenceLog[] = [];
  private ingestionUrl: string;
  private flushIntervalMs: number;
  private timer: NodeJS.Timeout | null = null;
  private isProcessing = false;

  constructor(ingestionUrl: string, flushIntervalMs = 100) {
    this.ingestionUrl = ingestionUrl;
    this.flushIntervalMs = flushIntervalMs;
    this.startTimer();
  }

  /**
   * Queue a log for asynchronous ingestion.
   */
  public log(item: InferenceLog): void {
    this.queue.push(item);
  }

  /**
   * Start the flushing background timer.
   */
  private startTimer(): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      this.flush();
    }, this.flushIntervalMs);
    
    // Allow Node process to exit even if the timer is still active
    if (this.timer.unref) {
      this.timer.unref();
    }
  }

  /**
   * Flush the queued logs to the ingestion endpoint.
   */
  public async flush(): Promise<void> {
    if (this.queue.length === 0 || this.isProcessing) return;

    this.isProcessing = true;
    const batch = [...this.queue];
    this.queue = [];

    try {
      await this.sendWithRetry(batch);
    } catch (err) {
      // In case we fail completely after retries, log to stderr but don't crash
      console.error("[@repo/sdk] Ingestion failed completely for batch:", err);
    } finally {
      this.isProcessing = false;
      // If items were added while processing, trigger another flush
      if (this.queue.length > 0) {
        this.flush();
      }
    }
  }

  /**
   * Send a batch of logs with exponential backoff retry logic.
   */
  private async sendWithRetry(batch: InferenceLog[], retries = 3, delay = 1000): Promise<void> {
    try {
      const response = await fetch(this.ingestionUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ logs: batch }),
      });

      if (!response.ok) {
        throw new Error(`Ingestion endpoint returned status: ${response.status}`);
      }
    } catch (error) {
      if (retries > 0) {
        console.warn(`[@repo/sdk] Ingestion attempt failed. Retrying in ${delay}ms... (Remaining attempts: ${retries})`, error);
        await new Promise((resolve) => setTimeout(resolve, delay));
        return this.sendWithRetry(batch, retries - 1, delay * 2);
      }
      throw error;
    }
  }

  /**
   * Clean up background processes and flush remaining queue items.
   */
  public async destroy(): Promise<void> {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    await this.flush();
  }
}
