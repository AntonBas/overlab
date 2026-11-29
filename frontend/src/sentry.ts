const dsn: string | undefined = import.meta.env.VITE_SENTRY_DSN;

let pending: Promise<void> = Promise.resolve();
let client: typeof import("./sentryClient") | null = null;

export function startErrorReporting(): Promise<void> {
  if (!dsn) {
    return Promise.resolve();
  }
  pending = pending.then(async () => {
    const Sentry = await import("./sentryClient");
    client = Sentry;
    if (Sentry.isInitialized()) {
      return;
    }
    Sentry.init({
      dsn,
      environment: import.meta.env.MODE,
    });
  });
  return pending;
}

export function stopErrorReporting(): Promise<void> {
  if (!dsn) {
    return Promise.resolve();
  }
  pending = pending.then(async () => {
    const Sentry = await import("./sentryClient");
    if (Sentry.isInitialized()) {
      await Sentry.close();
    }
  });
  return pending;
}

export function reportError(
  error: Error,
  componentStack?: string | null,
): Promise<void> {
  return pending.then(() => {
    client?.captureException(error, { extra: { componentStack } });
  });
}
