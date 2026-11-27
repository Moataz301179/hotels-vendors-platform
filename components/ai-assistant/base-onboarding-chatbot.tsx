"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import Link from "next/link";
import { X, Send, Loader2 } from "lucide-react";

interface AssistantAction {
  id: string;
  label: string;
  href: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  actions?: AssistantAction[];
}

export interface BotConfig {
  icon: React.ElementType;
  accentVar: string; // CSS custom property name e.g. "--accent-base" or "--success"
  title: string;
  subtitle: string;
  tooltip: string;
  initialMessage: string;
}

export function assistantFailureMessage(error: unknown) {
  return error instanceof Error && error.message === "SIGN_IN_REQUIRED"
    ? "Sign in to use the secure procurement assistant against your organization’s authorized records."
    : error instanceof Error && error.message === "AI_PROVIDER_UNAVAILABLE"
      ? "The AI Assistant model is temporarily unavailable. Please retry in a moment."
      : "The assistant service is temporarily unavailable. Please retry in a moment.";
}

export function BaseOnboardingBot({ config }: { config: BotConfig }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: config.initialMessage },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = useCallback(
    async (text?: string) => {
      const msg = text || input;
      if (!msg.trim() || loading) return;

      const userMsg: Message = { role: "user", content: msg.trim() };
      setMessages((prev) => [...prev, userMsg]);
      setInput("");
      setLoading(true);

      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      try {
        // Always call the current origin so the live AI Assistant hits this release.
        const res = await fetch("/api/v2/assistant", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: userMsg.content, messages: [...messages, userMsg], mode: "public" }),
        });

        const payload = (await res.json().catch(() => ({}))) as {
          text?: string;
          content?: string;
          error?: string;
          code?: string;
          actions?: AssistantAction[];
        };

        if (res.status === 401) throw new Error("SIGN_IN_REQUIRED");
        if (res.status === 503 || payload.code === "AI_PROVIDER_UNAVAILABLE") {
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (last?.role === "assistant") {
              last.content =
                "The AI Assistant is temporarily unavailable right now. Public product pages still work — use a link below, or try again in a moment.";
              last.actions = Array.isArray(payload.actions) ? payload.actions.slice(0, 4) : undefined;
            }
            return next;
          });
          return;
        }
        if (!res.ok) throw new Error(payload.error || `HTTP ${res.status}`);
        setMessages((prev) => {
          const next = [...prev];
          const last = next[next.length - 1];
          if (last?.role === "assistant") {
            last.content = payload.text || payload.content || "The assistant returned no answer.";
            last.actions = Array.isArray(payload.actions) ? payload.actions.slice(0, 4) : undefined;
          }
          return next;
        });
      } catch (error) {
        setMessages((prev) => {
          const newMsgs = [...prev];
          const last = newMsgs[newMsgs.length - 1];
          if (last?.role === "assistant" && !last.content) {
            last.content = assistantFailureMessage(error);
          }
          return newMsgs;
        });
      } finally {
        setLoading(false);
      }
    },
    [input, loading, messages]
  );

  const Icon = config.icon;
  const accentVar = config.accentVar;

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="hv-public-chat fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-50 group"
          title={config.tooltip}
          aria-label="Open HOTELSVENDORS AI Assistant"
        >
          <div className="relative">
            <div
              className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center transition-all duration-300 hover:scale-110 shadow-lg"
              style={{
                backgroundColor: "var(--hv-surface)",
                border: "2px solid var(--hv-button-bg)",
                boxShadow: "none",
              }}
            >
              <Icon size={24} color="var(--hv-text-primary)" strokeWidth={2} />
            </div>
            <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[var(--hv-button-bg)] border-2 border-[var(--hv-text-secondary)] animate-pulse" />
            <div className="absolute -top-12 right-0 max-w-[calc(100vw-3rem)] px-3 py-1.5 rounded-lg border text-[11px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" style={{ background: "var(--hv-surface)", borderColor: "var(--hv-border)", color: "var(--hv-text-primary)" }}>
              {config.tooltip}
            </div>
          </div>
        </button>
      )}

      {open && (
        <div
          className="hv-public-chat fixed bottom-6 right-6 z-50 w-[400px] max-w-[calc(100vw-2rem)] h-[600px] max-h-[calc(100vh-4rem)] rounded-2xl flex flex-col overflow-hidden transition-all duration-300"
          style={{
            backgroundColor: "var(--hv-surface)",
            border: "1px solid var(--hv-border)",
            boxShadow: "none",
            fontFamily: "var(--font-body), 'Plus Jakarta Sans', sans-serif",
          }}
        >
          <div
            className="flex items-center justify-between px-4 py-3 shrink-0"
            style={{
              borderBottom: "1px solid var(--hv-text-primary)",
              backgroundColor: "var(--hv-canvas)",
            }}
          >
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center"
                style={{ backgroundColor: "var(--hv-button-bg)" }}
              >
                <Icon size={16} color="var(--hv-button-text)" strokeWidth={2.2} />
              </div>
              <div>
                <p className="text-sm font-bold" style={{ color: "var(--hv-text-primary)" }}>{config.title}</p>
                <p className="text-[10px] flex items-center gap-1" style={{ color: "var(--hv-text-secondary)" }}>
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: `var(${accentVar})` }}
                  />
                  {config.subtitle}
                </p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-1.5 rounded-lg border border-transparent hover:bg-[var(--status-verified)]/10 hover:border-[var(--status-verified)] text-[var(--hv-text-primary)] transition-colors"
              style={{ color: "var(--hv-text-primary)", borderColor: "var(--status-verified)" }}
              aria-label="Close AI Assistant"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className="max-w-[85%] space-y-2">
                  <div
                    className={`rounded-2xl px-4 py-3 text-[13px] leading-relaxed ${
                      msg.role === "user" ? "" : ""
                    }`}
                    style={
                      msg.role === "user"
                        ? { backgroundColor: "var(--hv-button-bg)", color: "var(--hv-button-text)" }
                        : { backgroundColor: "var(--hv-canvas)", border: "1px solid var(--hv-border)", color: "var(--hv-text-primary)" }
                    }
                  >
                    {msg.content}
                  </div>
                  {msg.role === "assistant" && msg.actions && msg.actions.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {msg.actions.map((action) => (
                        <Link
                          key={action.id}
                          href={action.href}
                          className="inline-flex items-center rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors"
                          style={{ backgroundColor: "var(--hv-surface)", border: "1px solid var(--hv-border)", color: "var(--hv-text-primary)" }}
                        >
                          {action.label}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div
                  className="rounded-2xl px-4 py-3"
                  style={{ backgroundColor: "var(--hv-canvas)", border: "1px solid var(--hv-border)" }}
                >
                  <Loader2 size={16} className="animate-spin" style={{ color: `var(${accentVar})` }} />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="px-4 pb-3 pt-2 shrink-0">
            <div
              className="flex items-center gap-2 rounded-xl px-3 py-2"
              style={{ backgroundColor: "var(--hv-canvas)", border: "1px solid var(--status-verified)" }}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                placeholder="Ask the AI Assistant..."
                disabled={loading}
                className="flex-1 bg-transparent text-[13px] text-[var(--hv-text-primary)] placeholder:text-[var(--hv-text-secondary)] focus:outline-none"
                style={{ caretColor: "var(--hv-text-primary)" }}
              />
              <button
                onClick={() => handleSend()}
                disabled={loading || !input.trim()}
                className="p-1.5 rounded-lg border transition-colors disabled:opacity-30"
                style={{ backgroundColor: input.trim() ? "var(--hv-button-bg)" : "transparent", borderColor: "var(--hv-button-bg)", color: input.trim() ? "var(--hv-button-text)" : "var(--hv-text-primary)" }}
                aria-label="Send message"
              >
                <Send size={14} color={input.trim() ? "var(--hv-button-text)" : "var(--hv-text-primary)"} />
              </button>
            </div>
            <p className="text-[9px] text-[var(--hv-text-primary)]/80 text-center mt-2 pb-0.5">
              Public guidance never accesses organization records.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
