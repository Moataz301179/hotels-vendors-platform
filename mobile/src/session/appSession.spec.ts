import { describe, expect, it } from "vitest";
import { validateDevOrigin } from "../api/hovin";
import { DEV_ROLES, isDevRole } from "./devSession";

const preview = { allowPrivateHttp: true };
const strict = { allowPrivateHttp: false };

describe("preview dev origin validation", () => {
  it("fails closed for missing and malformed origins", () => {
    expect(validateDevOrigin(undefined, preview)).toMatchObject({ ok: false, code: "DEV_ORIGIN_REQUIRED" });
    expect(validateDevOrigin("   ", preview)).toMatchObject({ ok: false, code: "DEV_ORIGIN_REQUIRED" });
    expect(validateDevOrigin("not a url", preview)).toMatchObject({ ok: false, code: "DEV_ORIGIN_INVALID" });
  });

  it("accepts HTTPS and normalises away path, query and credentials", () => {
    expect(validateDevOrigin("https://review.example.com/api?x=1", strict)).toEqual({
      ok: true,
      origin: "https://review.example.com",
    });
    expect(validateDevOrigin("https://user:pass@review.example.com", strict)).toEqual({
      ok: true,
      origin: "https://review.example.com",
    });
  });

  it("rejects public HTTP even in preview mode", () => {
    expect(validateDevOrigin("http://hotelsvendors.com", preview)).toMatchObject({
      ok: false,
      code: "DEV_ORIGIN_INSECURE",
    });
    expect(validateDevOrigin("http://8.8.8.8:3000", preview)).toMatchObject({
      ok: false,
      code: "DEV_ORIGIN_INSECURE",
    });
  });

  it("allows private LAN and loopback HTTP only in preview mode", () => {
    for (const origin of [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://[::1]:3000",
      "http://10.0.4.12:3000",
      "http://172.16.0.9:3000",
      "http://172.31.255.1:3000",
      "http://192.168.1.50:3000",
      "http://devbox.local:3000",
    ]) {
      expect(validateDevOrigin(origin, preview), origin).toEqual({ ok: true, origin: new URL(origin).origin });
      expect(validateDevOrigin(origin, strict), origin).toMatchObject({ ok: false, code: "DEV_ORIGIN_INSECURE" });
    }
  });

  it("does not treat other 172.x ranges as private", () => {
    for (const origin of ["http://172.15.0.1:3000", "http://172.32.0.1:3000"]) {
      expect(validateDevOrigin(origin, preview), origin).toMatchObject({ ok: false, code: "DEV_ORIGIN_INSECURE" });
    }
  });
});

describe("preview dev roles", () => {
  it("offers exactly the five review roles", () => {
    expect(DEV_ROLES).toEqual(["HOTEL", "SUPPLIER", "SHIPPING", "FACTORING", "ADMIN"]);
  });

  it("rejects unknown and non-string roles", () => {
    expect(isDevRole("HOTEL")).toBe(true);
    expect(isDevRole("PLATFORM_ADMIN")).toBe(false);
    expect(isDevRole(42)).toBe(false);
  });
});
