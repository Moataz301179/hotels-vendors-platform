import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Guard: binding quote acceptance must stay off the phone until the owner
 * authorizes it. This fails loudly if a client method or route is added by
 * accident, which is exactly the kind of change that must never be silent.
 */
describe("mobile quote acceptance guard", () => {
  const api = readFileSync(resolve(__dirname, "hovin.ts"), "utf8");
  const quotes = readFileSync(resolve(__dirname, "../../app/quotes.tsx"), "utf8");

  it("has no client method that calls the binding acceptance endpoint", () => {
    expect(api).not.toContain("/api/v2/quotes/accept");
    expect(api).not.toMatch(/acceptQuote|accept_quote|quotesAccept/);
  });

  it("keeps the comparison screen read-only", () => {
    expect(quotes).not.toContain("accept");
    expect(quotes).not.toContain("createOrder");
  });
});
