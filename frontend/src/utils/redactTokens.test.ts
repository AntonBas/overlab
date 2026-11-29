import { describe, expect, it } from "vitest";
import { redactTokens } from "./redactTokens";

describe("redactTokens", () => {
  it("hides the token of an emailed link", () => {
    expect(redactTokens("https://site.test/reset-password?token=secret")).toBe(
      "https://site.test/reset-password?token=redacted",
    );
  });

  it("keeps the other parameters and the hash", () => {
    expect(redactTokens("/verify-email?a=1&token=secret&b=2#top")).toBe(
      "/verify-email?a=1&token=redacted&b=2#top",
    );
  });

  it("leaves other addresses alone", () => {
    expect(redactTokens("/?tier=gold&q=token")).toBe("/?tier=gold&q=token");
  });
});
