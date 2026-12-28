import { Logger } from '@nestjs/common';

/**
 * OpenTelemetry tracing (#19). Enabled when OTEL_EXPORTER_OTLP_ENDPOINT is set.
 * Packages are loaded dynamically so local dev works without a collector.
 * Must be called before NestFactory.create() so HTTP/pg/ioredis are auto-instrumented.
 */
export function initTracing(): void {
  const endpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim();
  if (!endpoint) return;
  const logger = new Logger('Tracing');
  try {
    /* eslint-disable @typescript-eslint/no-require-imports */
    const { NodeSDK } = require('@opentelemetry/sdk-node');
    const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
    const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
    const sdk = new NodeSDK({
      serviceName: process.env.OTEL_SERVICE_NAME ?? 'aditya-media-api',
      traceExporter: new OTLPTraceExporter({ url: `${endpoint.replace(/\/$/, '')}/v1/traces` }),
      instrumentations: [
        getNodeAutoInstrumentations({ '@opentelemetry/instrumentation-fs': { enabled: false } }),
      ],
    });
    sdk.start();
    process.once('SIGTERM', () => void sdk.shutdown());
    logger.log(`OpenTelemetry tracing enabled -> ${endpoint}`);
  } catch (err) {
    logger.warn(
      `OpenTelemetry packages not installed, tracing disabled: ${(err as Error).message}`,
    );
  }
}
