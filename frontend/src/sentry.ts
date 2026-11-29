import type { Breadcrumb, ErrorEvent } from "@sentry/react";
import { redactTokens } from "./utils/redactTokens";

const BREADCRUMB_ADDRESS_KEYS = ["url", "from", "to"];

function redactEvent(event: ErrorEvent): ErrorEvent {
  const { request } = event;
  if (request?.url) {
    request.url = redactTokens(request.url);
  }
  if (request?.headers?.Referer) {
    request.headers.Referer = redactTokens(request.headers.Referer);
  }
  return event;
}

function redactBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb {
  const { data } = breadcrumb;
  if (data) {
    for (const key of BREADCRUMB_ADDRESS_KEYS) {
      const address: unknown = data[key];
      if (typeof address === "string") {
        data[key] = redactTokens(address);
      }
    }
  }
  return breadcrumb;
}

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
      beforeSend: redactEvent,
      beforeBreadcrumb: redactBreadcrumb,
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
