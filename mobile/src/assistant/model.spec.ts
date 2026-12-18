import { afterEach, describe, expect, it, vi } from "vitest";
import { createHovinClient, HovinApiError } from "../api/hovin";
import { assistantErrorMessage } from "./model";

afterEach(() => {
  delete process.env.EXPO_PUBLIC_HOVIN_API_ORIGIN;
  vi.unstubAllGlobals();
});

describe("mobile assistant contract", () => {
  it("sends only a user question and owned conversation ID with the Clerk token", async () => {
    process.env.EXPO_PUBLIC_HOVIN_API_ORIGIN = "https://staging.example.com";
    const fetchReply = vi.fn().mockResolvedValue(new Response(JSON.stringify({ text: "Two orders were observed.", conversationId: "conversation-1", toolsUsed: ["spend_snapshot"], evidence: [] }), { headers: { "content-type": "application/json" } }));
    vi.stubGlobal("fetch", fetchReply);

    const answer = await createHovinClient(async () => "clerk-token").askAssistant("What orders can you verify?", "conversation-1");
    expect(answer.conversationId).toBe("conversation-1");
    const [url, init] = fetchReply.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://staging.example.com/api/v2/assistant");
    // The client explicitly declares the workspace surface; the API treats
    // "workspace" as the default, so the payload carries both fields.
    expect(JSON.parse(String(init.body))).toEqual({ question: "What orders can you verify?", conversationId: "conversation-1", mode: "workspace" });
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer clerk-token");
  });

  it("rejects a public answer when the Clerk account is not resolved", async () => {
    process.env.EXPO_PUBLIC_HOVIN_API_ORIGIN = "https://staging.example.com";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ text: "Public help", scope: "public-llm", toolsUsed: [] }), { headers: { "content-type": "application/json" } })));
    await expect(createHovinClient(async () => "clerk-token").askAssistant("What is on this account?")).rejects.toMatchObject({ status: 401, code: "ASSISTANT_ACCOUNT_NOT_RESOLVED" });
  });

  it("keeps provider and access failures explicit", () => {
    expect(assistantErrorMessage(new HovinApiError(503, "AI_PROVIDER_UNAVAILABLE"), "en")).toContain("unavailable");
    expect(assistantErrorMessage(new HovinApiError(403, "ASSISTANT_PERMISSION_DENIED"), "en")).toContain("permission");
  });
});
