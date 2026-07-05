export interface Reporter {
  error(error: Error, context?: Record<string, unknown>): void;
  event(name: string, payload: Record<string, unknown>): void;
}

export const NOOP_REPORTER: Reporter = {
  error() {},
  event() {},
};

export class ConsoleReporter implements Reporter {
  error(error: Error, context?: Record<string, unknown>): void {
    // eslint-disable-next-line no-console
    console.error(JSON.stringify({ level: 'error', name: error.name, message: error.message, stack: error.stack, context }));
  }
  event(name: string, payload: Record<string, unknown>): void {
    // eslint-disable-next-line no-console
    console.log(JSON.stringify({ level: 'event', event: name, payload }));
  }
}
