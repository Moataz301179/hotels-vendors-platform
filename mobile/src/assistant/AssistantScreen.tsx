import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from "react-native";
import { useRouter } from "expo-router";
import type { AssistantReply } from "../api/hovin";
import { useLocale } from "../i18n";
import { usePhoneContext } from "../session/usePhone";
import { colors, fonts, radius, space, type as typeScale } from "../theme";
import { Button, Notice, ScreenState, T } from "../components/ui";
import { assistantCopy, assistantErrorMessage, type AssistantLanguage } from "./model";

type Turn = { id: number; role: "user" | "assistant"; text: string; evidence?: AssistantReply["evidence"] };

export function AssistantScreen() {
  const phone = usePhoneContext();
  const { language } = useLocale();
  const router = useRouter();
  const selectedLanguage: AssistantLanguage = language === "ar" ? "ar" : "en";
  const copy = assistantCopy[selectedLanguage];
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextId = useRef(1);
  const scroll = useRef<ScrollViewInstance>(null);

  // Conversation IDs are bound to one Clerk account on the server. Never carry
  // one into another account, and never persist chat text on the device.
  useEffect(() => {
    setTurns([]);
    setConversationId(null);
    setQuestion("");
    setError(null);
  }, [phone.accountId]);

  async function ask(value: string) {
    const submitted = value.trim().slice(0, 2000);
    if (!submitted || pending) return;
    setQuestion("");
    setError(null);
    setPending(true);
    setTurns((current) => [...current, { id: nextId.current++, role: "user", text: submitted }]);
    try {
      const reply = await phone.client().askAssistant(submitted, conversationId ?? undefined);
      setConversationId(reply.conversationId);
      setTurns((current) => [...current, { id: nextId.current++, role: "assistant", text: reply.text, evidence: reply.evidence }]);
    } catch (cause) {
      setError(assistantErrorMessage(cause, selectedLanguage));
    } finally {
      setPending(false);
    }
  }

  if (!phone.home) return <ScreenState title={copy.thinking} />;

  const links: Array<{ label: string; href: "/catalog" | "/quotes" | "/orders" | "/requests" | "/rfqs" }> = [];
  if (phone.home.plan.capabilities.includes("catalog")) links.push({ label: copy.catalog, href: "/catalog" });
  if (phone.home.plan.workspace === "hotel" && phone.home.permissions.includes("order:read")) links.push({ label: copy.rfqs, href: "/rfqs" });
  if (phone.home.plan.capabilities.includes("compare-quotes")) links.push({ label: copy.quotes, href: "/quotes" });
  if (phone.home.plan.capabilities.includes("supplier-response")) links.push({ label: copy.requests, href: "/requests" });
  if (phone.home.plan.capabilities.includes("orders")) links.push({ label: copy.orders, href: "/orders" });

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.paper }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90} testID="screen-assistant">
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}
        contentContainerStyle={{ padding: space.lg, paddingBottom: space.xl, gap: space.md }}
      >
        <View style={{ gap: space.xs }}>
          <T kind="title">{copy.title}</T>
          <T kind="body" tone="muted">{copy.description}</T>
        </View>
        <Notice>{copy.boundary}</Notice>

        {turns.length === 0 ? (
          <View style={{ gap: space.sm }}>
            <T kind="caption" tone="muted">{copy.empty}</T>
            {[copy.questionOne, copy.questionTwo].map((prompt) => (
              <Pressable
                key={prompt}
                accessibilityRole="button"
                onPress={() => void ask(prompt)}
                disabled={pending}
                style={{ borderWidth: 1, borderColor: colors.frame, borderRadius: radius.md, padding: space.md, backgroundColor: colors.card }}
              >
                <T kind="body">{prompt}</T>
              </Pressable>
            ))}
          </View>
        ) : null}

        {turns.map((turn) => (
          <View
            key={turn.id}
            style={{
              alignSelf: turn.role === "user" ? "flex-end" : "stretch",
              maxWidth: turn.role === "user" ? "88%" : "100%",
              borderWidth: 1,
              borderColor: colors.frame,
              borderRadius: radius.md,
              backgroundColor: turn.role === "user" ? colors.paperMid : colors.card,
              padding: space.md,
              gap: space.sm,
            }}
          >
            <T kind="body">{turn.text}</T>
            {turn.role === "assistant" ? (
              <View style={{ gap: space.xs }}>
                <T kind="caption" tone="muted">{turn.evidence?.length ? copy.source : copy.noSource}</T>
                {turn.evidence?.map((item) => (
                  <T key={`${item.tool}-${item.observedAt}`} kind="caption" tone="muted">
                    {`${item.tool.replace(/_/g, " ")} · ${new Date(item.observedAt).toLocaleString(selectedLanguage === "ar" ? "ar-EG" : "en-US")}`}
                  </T>
                ))}
              </View>
            ) : null}
          </View>
        ))}
        {pending ? <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}><ActivityIndicator color={colors.ink} /><T kind="caption" tone="muted">{copy.thinking}</T></View> : null}
        {error ? <Notice tone="danger">{error}</Notice> : null}

        {links.length ? (
          <View style={{ gap: space.sm }}>
            <T kind="caption" tone="muted">{copy.links}</T>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
              {links.map((link) => (
                <Pressable
                  key={link.href}
                  accessibilityRole="button"
                  onPress={() => router.push(link.href)}
                  style={{ borderWidth: 1, borderColor: colors.frame, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.sm }}
                >
                  <T kind="label">{link.label}</T>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
      <View style={{ padding: space.md, gap: space.sm, borderTopWidth: 1, borderTopColor: colors.frame, backgroundColor: colors.chrome }}>
        <TextInput
          value={question}
          onChangeText={setQuestion}
          multiline
          maxLength={2000}
          editable={!pending}
          placeholder={copy.prompt}
          placeholderTextColor={colors.muted}
          accessibilityLabel={copy.prompt}
          style={{ minHeight: 50, maxHeight: 120, color: colors.ink, backgroundColor: colors.card, borderColor: colors.frame, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm, fontFamily: fonts.bodyRegular, fontSize: typeScale.body.fontSize }}
        />
        <Button label={copy.send} onPress={() => void ask(question)} disabled={pending || !question.trim()} testID="assistant-send" />
      </View>
    </KeyboardAvoidingView>
  );
}
