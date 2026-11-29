import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sentry = vi.hoisted(() => ({
  init: vi.fn(),
  close: vi.fn(() => Promise.resolve(true)),
  isInitialized: vi.fn(() => false),
  captureException: vi.fn(),
}));

vi.mock("@sentry/react", () => sentry);

describe("sentry", () => {
  beforeEach(() => {
    sentry.init.mockClear();
    sentry.close.mockClear();
    sentry.captureException.mockClear();
    sentry.isInitialized.mockReset();
    sentry.isInitialized.mockReturnValue(false);
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("does nothing until reporting is started", async () => {
    vi.stubEnv("VITE_SENTRY_DSN", "https://key@sentry.example/1");

    await import("./sentry");

    expect(sentry.init).not.toHaveBeenCalled();
  });

  it("starts with the dsn from the environment", async () => {
    vi.stubEnv("VITE_SENTRY_DSN", "https://key@sentry.example/1");
    const { startErrorReporting } = await import("./sentry");

    await startErrorReporting();

    expect(sentry.init).toHaveBeenCalledWith(
      expect.objectContaining({
        dsn: "https://key@sentry.example/1",
        environment: "test",
      }),
    );
  });

  it("hides tokens in the addresses it sends", async () => {
    vi.stubEnv("VITE_SENTRY_DSN", "https://key@sentry.example/1");
    const { startErrorReporting } = await import("./sentry");
    await startErrorReporting();
    const [options] = sentry.init.mock.calls[0] as unknown as [
      {
        beforeSend: (event: object) => object;
        beforeBreadcrumb: (breadcrumb: object) => object;
      },
    ];

    const event = options.beforeSend({
      request: {
        url: "https://site.test/reset-password?token=secret",
        headers: { Referer: "https://site.test/verify-email?token=secret" },
      },
    });
    const breadcrumb = options.beforeBreadcrumb({
      category: "navigation",
      data: { from: "/confirm-deletion?token=secret", to: "/login" },
    });

    expect(JSON.stringify([event, breadcrumb])).not.toContain("secret");
  });

  it("does not start twice", async () => {
    vi.stubEnv("VITE_SENTRY_DSN", "https://key@sentry.example/1");
    sentry.isInitialized.mockReturnValue(true);
    const { startErrorReporting } = await import("./sentry");

    await startErrorReporting();

    expect(sentry.init).not.toHaveBeenCalled();
  });

  it("closes the client when reporting is stopped", async () => {
    vi.stubEnv("VITE_SENTRY_DSN", "https://key@sentry.example/1");
    sentry.isInitialized.mockReturnValue(true);
    const { stopErrorReporting } = await import("./sentry");

    await stopErrorReporting();

    expect(sentry.close).toHaveBeenCalled();
  });

  it("drops errors until the visitor has allowed reporting", async () => {
    vi.stubEnv("VITE_SENTRY_DSN", "https://key@sentry.example/1");
    const { reportError } = await import("./sentry");

    await reportError(new Error("boom"));

    expect(sentry.captureException).not.toHaveBeenCalled();
  });

  it("reports errors once reporting has started", async () => {
    vi.stubEnv("VITE_SENTRY_DSN", "https://key@sentry.example/1");
    const { reportError, startErrorReporting } = await import("./sentry");
    const error = new Error("boom");
    void startErrorReporting();

    await reportError(error, "at Broken");

    expect(sentry.captureException).toHaveBeenCalledWith(error, {
      extra: { componentStack: "at Broken" },
    });
  });

  it("stays disabled without a dsn", async () => {
    vi.stubEnv("VITE_SENTRY_DSN", "");
    const { startErrorReporting, stopErrorReporting } =
      await import("./sentry");

    await startErrorReporting();
    await stopErrorReporting();

    expect(sentry.init).not.toHaveBeenCalled();
    expect(sentry.close).not.toHaveBeenCalled();
  });
});
