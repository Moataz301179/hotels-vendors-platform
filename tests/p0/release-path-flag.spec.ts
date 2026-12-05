import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  handleWebhook: vi.fn(async () => ({ processed: true })),
  submitRelease: vi.fn(async () => ({ instructionId: "ins_1", status: "SUBMITTED" })),
}));
const handleWebhook = mocks.handleWebhook;
const submitRelease = mocks.submitRelease;

vi.mock("@/lib/payments/oliv", () => ({
  olivFinanceAdapter: { handleWebhook: mocks.handleWebhook, id: "oliv_finance" },
  olivAdapter: { id: "oliv_finance" },
}));
vi.mock("@/lib/payments/release/funder-oliv", () => ({
  olivReleaseFunder: { submit: mocks.submitRelease, lookup: vi.fn(), id: "oliv_release" },
}));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

import { POST as releasePost } from "@/app/api/v2/payments/releases/route";
import { POST as callbackPost } from "@/app/api/webhooks/funders/oliv/route";
import { releasePathEnabled, RELEASE_PATH_DISABLED_BODY } from "@/lib/payments/release/flag";

describe("release path flag", () => {
  const saved = process.env.HV_RELEASE_PATH_ENABLED;
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.HV_RELEASE_PATH_ENABLED = "false";
  });
  afterEach(() => {
    if (saved === undefined) delete process.env.HV_RELEASE_PATH_ENABLED;
    else process.env.HV_RELEASE_PATH_ENABLED = saved;
  });

  it("is off when the flag says false, even under test", () => {
    expect(releasePathEnabled()).toBe(false);
  });

  it("refuses a release with 501 and the disabled body, and never reaches the funder", async () => {
    const res = await releasePost(new Request("http://localhost/api/v2/payments/releases", { method: "POST", body: "{}" }));
    expect(res.status).toBe(501);
    const body = await res.json();
    expect(body.error).toBe(RELEASE_PATH_DISABLED_BODY.error);
    expect(body.detail).toBe(RELEASE_PATH_DISABLED_BODY.detail);
    expect(submitRelease).not.toHaveBeenCalled();
  });

  it("refuses a funder callback with 501 and the disabled body, and never verifies a signature", async () => {
    const res = await callbackPost(
      new Request("http://localhost/api/webhooks/funders/oliv", {
        method: "POST",
        headers: { "x-oliv-signature": "deadbeef" },
        body: JSON.stringify({ event_id: "evt_1", timestamp: new Date().toISOString(), instruction_id: "ins_1" }),
      }),
    );
    expect(res.status).toBe(501);
    const body = await res.json();
    expect(body.error).toBe(RELEASE_PATH_DISABLED_BODY.error);
    expect(handleWebhook).not.toHaveBeenCalled();
  });
});
