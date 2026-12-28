import { CircuitBreaker } from './circuit-breaker';

describe('CircuitBreaker', () => {
  it('opens after threshold failures, short-circuits, then recovers via half-open probe', async () => {
    const b = new CircuitBreaker({
      name: 't1',
      failureThreshold: 2,
      resetTimeoutMs: 400,
      callTimeoutMs: 2000,
    });
    const fail = () => Promise.reject(new Error('down'));
    await expect(b.execute(fail)).rejects.toThrow('down');
    await expect(b.execute(fail)).rejects.toThrow('down');
    expect(b.snapshot().state).toBe('OPEN');

    const spy = jest.fn().mockResolvedValue('ok');
    await expect(b.execute(spy)).rejects.toThrow('OPEN');
    expect(spy).not.toHaveBeenCalled();

    await new Promise((r) => setTimeout(r, 450));
    await expect(b.execute(spy)).resolves.toBe('ok');
    expect(b.snapshot().state).toBe('CLOSED');
  });

  it('uses the fallback and enforces call timeouts', async () => {
    const b = new CircuitBreaker({ name: 't2', failureThreshold: 3, callTimeoutMs: 20 });
    const out = await b.execute(
      () => new Promise<string>((r) => setTimeout(() => r('late'), 100)),
      () => 'fallback',
    );
    expect(out).toBe('fallback');
  });
});
