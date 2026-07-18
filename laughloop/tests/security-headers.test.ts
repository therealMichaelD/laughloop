import { describe, expect, it } from "vitest";

import {
  API_NO_STORE_HEADERS,
  createSecurityHeaders,
} from "@/lib/security-headers";

function asRecord(headers: ReturnType<typeof createSecurityHeaders>) {
  return Object.fromEntries(headers.map(({ key, value }) => [key, value]));
}

describe("public security headers", () => {
  it("denies framing, browser sensors, MIME sniffing, and unsafe CSP targets", () => {
    const headers = asRecord(createSecurityHeaders(false));

    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Permissions-Policy"]).toBe(
      "camera=(), microphone=(), geolocation=()",
    );
    expect(headers["Content-Security-Policy"]).toContain("object-src 'none'");
    expect(headers["Content-Security-Policy"]).toContain(
      "frame-ancestors 'none'",
    );
    expect(headers["Content-Security-Policy"]).toContain("form-action 'self'");
    expect(headers["Content-Security-Policy"]).toContain(
      "upgrade-insecure-requests",
    );
    expect(headers["Content-Security-Policy"]).not.toContain("'unsafe-eval'");
  });

  it("permits only the development runtime additions during local HMR", () => {
    const headers = asRecord(createSecurityHeaders(true));
    expect(headers["Content-Security-Policy"]).toContain("'unsafe-eval'");
    expect(headers["Content-Security-Policy"]).toContain(
      "connect-src 'self' ws: http:",
    );
    expect(headers["Content-Security-Policy"]).not.toContain(
      "upgrade-insecure-requests",
    );
  });

  it("marks every API response private and non-cacheable", () => {
    expect(API_NO_STORE_HEADERS).toEqual([
      {
        key: "Cache-Control",
        value: "private, no-store, max-age=0, must-revalidate",
      },
    ]);
  });
});
