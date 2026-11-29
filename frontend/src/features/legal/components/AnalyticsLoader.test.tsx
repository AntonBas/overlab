import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetConsent, saveConsent } from "../consent/consentStore";
import { AnalyticsLoader } from "./AnalyticsLoader";

describe("AnalyticsLoader", () => {
  beforeEach(() => {
    resetConsent();
  });

  afterEach(() => {
    resetConsent();
  });

  it("hides tokens in the page address and the referrer", () => {
    saveConsent({ analytics: true, advertising: false });
    const { unmount } = render(<AnalyticsLoader />);

    const payload = window.overlabBeforeAnalyticsSend?.("event", {
      url: "/reset-password?token=secret",
      referrer: "https://site.test/verify-email?token=secret",
    });
    unmount();

    expect(payload).toEqual({
      url: "/reset-password?token=redacted",
      referrer: "https://site.test/verify-email?token=redacted",
    });
  });
});
