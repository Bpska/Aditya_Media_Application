export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export interface CircuitBreakerOptions {
  name: string;
  failureThreshold?: number;
  resetTimeoutMs?: number;
  callTimeoutMs?: number;
}

export interface CircuitSnapshot {
  name: string;
  state: CircuitState;
  failures: number;
  totalFailures: number;
  totalSuccesses: number;
  nextAttemptAt: string | null;
}

const registry = new Map<string, CircuitBreaker>();

/**
 * Lightweight production Circuit Breaker (#32) protecting external dependencies
 * (SMTP email, WhatsApp OTP gateway, S3 object storage, upstream HTTP calls)
 * from cascading failures when a downstream provider degrades.
 */
export class CircuitBreaker {
  private state: CircuitState = 'CLOSED';
  private consecutiveFailures = 0;
  private totalFailures = 0;
  private totalSuccesses = 0;
  private nextAttemptEpoch = 0;
  private halfOpenProbeInFlight = false;

  private readonly failureThreshold: number;
  private readonly resetTimeoutMs: number;
  private readonly callTimeoutMs: number;
  readonly name: string;

  constructor(options: CircuitBreakerOptions) {
    this.name = options.name;
    this.failureThreshold = options.failureThreshold ?? 5;
    this.resetTimeoutMs = options.resetTimeoutMs ?? 20_000;
    this.callTimeoutMs = options.callTimeoutMs ?? 12_000;
    registry.set(this.name, this);
  }

  static snapshots(): CircuitSnapshot[] {
    return Array.from(registry.values()).map((b) => b.snapshot());
  }

  snapshot(): CircuitSnapshot {
    return {
      name: this.name,
      state: this.state,
      failures: this.consecutiveFailures,
      totalFailures: this.totalFailures,
      totalSuccesses: this.totalSuccesses,
      nextAttemptAt:
        this.state === 'OPEN' && this.nextAttemptEpoch > Date.now()
          ? new Date(this.nextAttemptEpoch).toISOString()
          : null,
    };
  }

  async execute<T>(fn: () => Promise<T>, fallback?: (err: Error) => T | Promise<T>): Promise<T> {
    const now = Date.now();
    if (this.state === 'OPEN') {
      if (now < this.nextAttemptEpoch) {
        const openErr = new Error(`Circuit "${this.name}" is OPEN`);
        if (fallback) return fallback(openErr);
        throw openErr;
      }
      if (this.halfOpenProbeInFlight) {
        const probeErr = new Error(`Circuit "${this.name}" HALF_OPEN probe in progress`);
        if (fallback) return fallback(probeErr);
        throw probeErr;
      }
      this.state = 'HALF_OPEN';
      this.halfOpenProbeInFlight = true;
    }

    try {
      const result = await this.withTimeout(fn());
      this.onSuccess();
      return result;
    } catch (rawErr) {
      const err = rawErr instanceof Error ? rawErr : new Error(String(rawErr));
      this.onFailure();
      if (fallback) return fallback(err);
      throw err;
    } finally {
      this.halfOpenProbeInFlight = false;
    }
  }

  private withTimeout<T>(promise: Promise<T>): Promise<T> {
    if (this.callTimeoutMs <= 0) return promise;
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(
        () =>
          reject(new Error(`Circuit "${this.name}" call timed out after ${this.callTimeoutMs}ms`)),
        this.callTimeoutMs,
      );
      promise.then(
        (val) => {
          clearTimeout(timer);
          resolve(val);
        },
        (err) => {
          clearTimeout(timer);
          reject(err);
        },
      );
    });
  }

  private onSuccess() {
    this.consecutiveFailures = 0;
    this.totalSuccesses++;
    this.state = 'CLOSED';
  }

  private onFailure() {
    this.consecutiveFailures++;
    this.totalFailures++;
    if (this.state === 'HALF_OPEN' || this.consecutiveFailures >= this.failureThreshold) {
      this.state = 'OPEN';
      this.nextAttemptEpoch = Date.now() + this.resetTimeoutMs;
    }
  }
}
