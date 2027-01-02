// Sends the mean and p99 of each operation in a results file, of any language, to Sentry. Fails
// unless Sentry accepts them. Run by .github/workflows/benchmark-js.yaml.
import * as Sentry from "@sentry/node";

import {
  type BenchmarkResults,
  fail,
  readBenchmarkResults,
  requireArgument,
} from "./benchmark-format.ts";

const SEND_TIMEOUT_MILLISECONDS = 30_000;

type Transport = ReturnType<typeof Sentry.makeNodeTransport>;
type SendResult = ReturnType<Transport["send"]>;

function requireDsn(dsn: string | undefined): asserts dsn is string {
  if (!dsn) {
    fail("SENTRY_DSN is not set.");
  }
}

// Sentry.flush does not report a rejected or failed request, so this keeps the result of each one.
function initializeSentry(dsn: string): SendResult[] {
  const sendResults: SendResult[] = [];
  Sentry.init({
    dsn,
    // Only the metrics are wanted, not errors or traces of this script.
    defaultIntegrations: false,
    transport: (options) => {
      const transport = Sentry.makeNodeTransport(options);
      return {
        ...transport,
        send: (envelope) => {
          const result = transport.send(envelope);
          sendResults.push(result);
          return result;
        },
      };
    },
  });
  return sendResults;
}

function recordMetrics({ language, version, commit, cpu, operations }: BenchmarkResults): void {
  for (const { name, meanNanoseconds, p99Nanoseconds } of operations) {
    const options = {
      unit: "nanosecond",
      attributes: { language, operation: name, version, commit, cpu },
    };
    Sentry.metrics.gauge("benchmark.mean_nanoseconds", meanNanoseconds, options);
    Sentry.metrics.gauge("benchmark.p99_nanoseconds", p99Nanoseconds, options);
  }
}

async function requireFlushed(): Promise<void> {
  if (!(await Sentry.flush(SEND_TIMEOUT_MILLISECONDS))) {
    fail("Sending to Sentry timed out.");
  }
}

function requireSent(sendResults: SendResult[]): void {
  if (sendResults.length === 0) {
    fail("Nothing was sent to Sentry. Check SENTRY_DSN.");
  }
}

async function requireAccepted(sendResults: SendResult[]): Promise<void> {
  for (const result of await Promise.allSettled(sendResults)) {
    requireResponse(result);
    requireSuccessStatus(result.value.statusCode);
  }
}

function requireResponse<T>(
  result: PromiseSettledResult<T>,
): asserts result is PromiseFulfilledResult<T> {
  if (result.status === "rejected") {
    fail(`Sentry did not accept the results: ${result.reason}.`);
  }
}

function requireSuccessStatus(statusCode: number | undefined): void {
  if (statusCode === undefined || statusCode < 200 || statusCode >= 300) {
    fail(`Sentry did not accept the results: status ${statusCode}.`);
  }
}

const resultsPath = process.argv[2];
const dsn = process.env.SENTRY_DSN;
requireArgument(resultsPath, "node scripts/send-benchmarks.ts <results>");
requireDsn(dsn);

const sendResults = initializeSentry(dsn);
recordMetrics(readBenchmarkResults(resultsPath));
await requireFlushed();
requireSent(sendResults);
await requireAccepted(sendResults);
console.log("Sentry accepted the results.");
