import { useState, type ReactNode } from "react";
import { Image, ImageBackground, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { ScrollReveal, ScrollYContext } from "../motion/ScrollReveal";
import { LinearGradient } from "expo-linear-gradient";
import type { CatalogProduct, PhoneHome, PhoneNotification, PhoneOrder, PhoneOrderDetail, PhoneProposal, PhoneTask, ReorderSuggestion } from "../api/hovin";
import { recordedQuoteSpan, recordedTotalCost, type RecordedQuote } from "../intelligence/quotes";
import { useLocale } from "../i18n";
import type { MessageKey } from "../i18n/messages";
import {
  CheckpointRail,
  MotionEnter,
  ProcurementStageRail,
  procurementStageFromStatus,
} from "../motion";
import { colors, neon, neonIconTile, space } from "../theme";
import { buyerImageSource } from "../catalog/buyerImage";
import { FieldShade } from "../components/FieldShade";
import { Button, Field, Group, Notice, Pan, Row, Status, T, Wordmark, factLabel } from "../components/ui";
import { type BundlePromotion } from "../market/commodities";

const ORDER_STATUS_KEYS: Record<string, MessageKey> = {
  DRAFT: "order.status.DRAFT",
  PENDING_APPROVAL: "order.status.PENDING_APPROVAL",
  APPROVED: "order.status.APPROVED",
  SUPPLIER_ACCEPTED: "order.status.SUPPLIER_ACCEPTED",
  CONFIRMED: "order.status.CONFIRMED",
  IN_TRANSIT: "order.status.IN_TRANSIT",
  PARTIALLY_DELIVERED: "order.status.PARTIALLY_DELIVERED",
  DELIVERED: "order.status.DELIVERED",
  REJECTED: "order.status.REJECTED",
  DISPUTED: "order.status.DISPUTED",
  CANCELLED: "order.status.CANCELLED",
};

function orderStatusLabel(status: string, t: (key: MessageKey) => string) {
  const key = ORDER_STATUS_KEYS[status];
  return key ? t(key) : status;
}

export function ChromeBar() {
  return (
    <View style={{ backgroundColor: colors.chrome }}>
      <View style={{ paddingHorizontal: space.lg, paddingVertical: 20, alignItems: "center" }}>
        <Wordmark width={124} />
      </View>
      <View style={{ height: 1, backgroundColor: colors.lineSoft, opacity: 0.55 }} />
    </View>
  );
}

export function Page({
  children,
  refreshing = false,
  onRefresh,
  testID,
}: {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  testID?: string;
}) {
  // Scroll position shared with ScrollReveal cards so each card fades and
  // rises into place with the scroll, instead of all being present at once.
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });
  return (
    <MotionEnter style={{ flex: 1 }}>
      <FieldShade style={{ flex: 1 }} testID={testID}>
        <ScrollYContext.Provider value={scrollY}>
          <Animated.ScrollView
            onScroll={onScroll}
            scrollEventThrottle={16}
            contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.md + 4, paddingBottom: space.xl + 12, gap: 20 }}
            style={{ flex: 1, backgroundColor: "transparent" }}
            showsVerticalScrollIndicator={false}
            refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.ink} /> : undefined}
          >
            {children}
          </Animated.ScrollView>
        </ScrollYContext.Provider>
      </FieldShade>
    </MotionEnter>
  );
}

function initialsFor(label: string): string {
  const parts = label.replace(/[^\p{L}\p{N} ]+/gu, " ").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "HV";
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
}

function SurfaceHeader({ icon, title, subtitle }: { icon: keyof typeof Ionicons.glyphMap; title: string; subtitle?: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <View style={{ width: 46, height: 46, borderRadius: 15, alignItems: "center", justifyContent: "center", ...neonIconTile }}>
        <Ionicons name={icon} size={22} color={colors.blue} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T kind="headline">{title}</T>
        {subtitle ? <T kind="caption" tone="muted">{subtitle}</T> : null}
      </View>
    </View>
  );
}

function EmptyCard({ icon, title, hint }: { icon: keyof typeof Ionicons.glyphMap; title: string; hint?: string }) {
  return (
    <Pan style={{ alignItems: "center", gap: 8, paddingVertical: 26 }}>
      <View style={{ width: 56, height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center", ...neonIconTile }}>
        <Ionicons name={icon} size={26} color={colors.blue} />
      </View>
      <T kind="label">{title}</T>
      {hint ? <T kind="caption" tone="muted">{hint}</T> : null}
    </Pan>
  );
}

function ActionCard({ icon, title, detail, onPress, testID, accent = false }: { icon: keyof typeof Ionicons.glyphMap; title: string; detail?: string; onPress: () => void; testID?: string; accent?: boolean }) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row", alignItems: "center", gap: 12,
        borderRadius: 16, borderWidth: 1,
        borderColor: pressed ? colors.blue : neon.frame,
        ...neon.glow,
        backgroundColor: colors.paperRaised, padding: 14,
        opacity: pressed ? 0.86 : 1,
        transform: [{ scale: pressed ? 0.99 : 1 }],
      })}
    >
      <View style={{ width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center", ...neonIconTile, backgroundColor: accent ? colors.blue : neonIconTile.backgroundColor }}>
        <Ionicons name={icon} size={20} color={accent ? colors.onBlue : colors.blue} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T kind="label">{title}</T>
        {detail ? <T kind="caption" tone="muted">{detail}</T> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

export function ProposalBlock({
  proposal,
  onPress,
  // Owner direction: the app ground is OLED black. A full-width ivory block
  // reads as a light theme on a dark screen, so the proposal defaults to the
  // dark pan and the ivory fill is reserved for a deliberate second surface.
  tone = "dark",
}: {
  proposal: PhoneProposal;
  onPress: () => void;
  tone?: "dark" | "white";
}) {
  const { t, isRtl } = useLocale();
  const title = t(`proposal.${proposal.action}.title` as MessageKey);
  return (
    <Pan tone={tone} style={{ gap: space.md }}>
      <T kind="title">{title}</T>
      {proposal.evidence.length ? (
        <View style={{ gap: 8 }}>
          {proposal.evidence.map((fact) => (
            <View key={`${fact.key}-${fact.value}`} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: space.md }}>
              <View style={{ flexShrink: 1 }}>
                <T kind="label" tone="muted">{t(factLabel(fact.key))}</T>
              </View>
              <View style={{ flexShrink: 0 }}>
                <T kind="headline" style={{ writingDirection: "ltr", textAlign: isRtl ? "left" : "right" }}>{fact.value}</T>
              </View>
            </View>
          ))}
        </View>
      ) : null}
      {proposal.action === "wait" ? null : (
        <Button label={t("action.continue")} onPress={onPress} testID="proposal-continue" />
      )}
    </Pan>
  );
}

export function HomeSurface({
  home,
  reorder = null,
  onOpenProposal,
  onOpenTask,
  onOpenCatalog,
  onOpenStock,
  onOpenAssistant,
  onOpenCount,
  onOpenFunding,
  onSendRfq,
  onStageCart,
  rfqBusyProductId = null,
  cartCount = 0,
  rfqNote,
  refreshing,
  onRefresh,
  review = false,
  queued = 0,
  testID = "screen-home",
}: {
  home: PhoneHome;
  reorder?: ReorderSuggestion[] | null;
  onOpenProposal: (proposal: PhoneProposal) => void;
  onOpenTask: (task: PhoneTask) => void;
  onSendRfq?: (productId: string, name: string, unit: string, quantity: number) => void;
  onStageCart?: (productId: string, name: string, unit: string, quantity: number) => void;
  rfqBusyProductId?: string | null;
  cartCount?: number;
  rfqNote?: string;
  onOpenCatalog?: () => void;
  onOpenStock?: () => void;
  onOpenAssistant?: () => void;
  onOpenCount?: () => void;
  onOpenFunding?: () => void;
  refreshing?: boolean;
  onRefresh?: () => void;
  review?: boolean;
  queued?: number;
  testID?: string;
}) {
  const { t } = useLocale();
  return (
    <Page testID={testID} refreshing={refreshing} onRefresh={onRefresh}>
      {review ? <Notice>{t("state.review")}</Notice> : null}
      {queued ? <Notice tone="special">{`${queued} · ${t("home.queued")}`}</Notice> : null}
      {/* Visual hero: photographic stage from the /hovin product language. */}
      <View style={{ borderRadius: 20, overflow: "hidden", backgroundColor: colors.paperRaised }}>
        <ImageBackground source={require("../../assets/receiving-field.jpg")} style={{ minHeight: 224, justifyContent: "flex-end" }} imageStyle={{ opacity: 0.9 }}>
          <LinearGradient colors={["rgba(48,50,52,0.05)", "rgba(48,50,52,0.88)", "rgba(48,50,52,0.98)"]} style={{ paddingHorizontal: 18, paddingTop: 40, paddingBottom: 16, gap: 6 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={{ width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", ...neonIconTile }}>
                <Ionicons name="scan-outline" size={18} color={colors.blue} />
              </View>
              <T kind="caption" tone="muted" style={{ color: colors.cardWhite }}>{t("home.hero.eyebrow")}</T>
            </View>
            <T kind="headline" style={{ color: colors.cardWhite }}>{t("home.hero.title")}</T>
            <T kind="caption" tone="muted" style={{ color: colors.cardWhite }}>{t("home.hero.motif")}</T>
            <T kind="caption" tone="muted" style={{ color: colors.cardWhite }}>{`${t(workspaceTitle(home.plan.workspace))} · ${home.account.name || home.account.email || home.account.role}`}</T>
          </LinearGradient>
        </ImageBackground>
      </View>
      {/* Live numbers: what this account could act on right now. */}
      <View style={{ flexDirection: "row", gap: 8 }}>
        {([
          ["cube-outline", "home.stat.inbound", home.tasks.filter((task) => task.module === "receive").length],
          ["chatbubbles-outline", "home.stat.quotes", home.tasks.filter((task) => task.module === "quotes").length],
          ["checkmark-done-outline", "home.stat.actions", home.tasks.length],
        ] as const).map(([icon, labelKey, value]) => (
          <ScrollReveal key={labelKey} style={{ flex: 1 }}>
          <View style={{ flex: 1, gap: 4, paddingVertical: 14, paddingHorizontal: 12, borderRadius: 14, backgroundColor: colors.paperRaised, borderWidth: 1, borderColor: neon.frame, ...neon.glow }}>
            <Ionicons name={icon} size={18} color={colors.blue} />
            <T kind="title">{String(value)}</T>
            <T kind="caption" tone="muted">{t(labelKey)}</T>
          </View>
          </ScrollReveal>
        ))}
      </View>
      {onOpenAssistant ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("home.ask.title")}
          onPress={onOpenAssistant}
          style={({ pressed }) => ({
            flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 16,
            borderWidth: 1, borderColor: pressed ? colors.blue : colors.frame,
            backgroundColor: "rgba(122,78,156,0.12)", padding: 14,
          })}
        >
          <View style={{ width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: colors.blue }}>
            <Ionicons name="sparkles" size={20} color={colors.onBlue} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <T kind="label">{t("home.ask.title")}</T>
            <T kind="caption" tone="muted">{t("home.ask.subtitle")}</T>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>
      ) : null}
      {cartCount > 0 ? <Notice tone="special">{`${cartCount} · ${t("cart.summary.staged")}`}</Notice> : null}
      {rfqNote ? <T kind="caption" tone="muted">{rfqNote}</T> : null}
      {reorder && reorder.length > 0 ? (
        <View style={{ gap: space.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <T kind="caption" tone="muted">{t("home.reorder.title")}</T>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Ionicons name="sparkles-outline" size={14} color={colors.blue} />
              <T kind="caption" tone="muted">{t("home.reorder.hint")}</T>
            </View>
          </View>
          <View style={{ gap: 8 }}>
            {reorder.map((suggestion) => (
              <View
                key={suggestion.productId}
                style={{
                  flexDirection: "row", alignItems: "center", gap: 12,
                  borderRadius: 16, borderWidth: 1,
                  borderColor: rfqBusyProductId === suggestion.productId ? colors.blue : colors.frame,
                  backgroundColor: colors.paperRaised, padding: 12,
                }}
                testID={`reorder-row-${suggestion.productId}`}
              >
                <View style={{ width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", ...neonIconTile }}>
                  <Ionicons name="repeat-outline" size={19} color={colors.blue} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <T kind="label">{suggestion.name}</T>
                  <T kind="caption" tone="muted">{suggestion.basis}</T>
                </View>
                <View style={{ alignItems: "flex-end", gap: 2 }}>
                  <T kind="title">{String(suggestion.quantity)}</T>
                  <T kind="caption" tone="muted">{suggestion.unit}</T>
                </View>
                {onStageCart ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => onStageCart(suggestion.productId, suggestion.name, suggestion.unit, suggestion.quantity)}
                    style={({ pressed }) => ({ padding: 6, opacity: pressed ? 0.6 : 1 })}
                    testID={`reorder-stage-${suggestion.productId}`}
                  >
                    <Ionicons name="basket-outline" size={20} color={colors.blue} />
                  </Pressable>
                ) : null}
                {onSendRfq ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => onSendRfq(suggestion.productId, suggestion.name, suggestion.unit, suggestion.quantity)}
                    disabled={rfqBusyProductId !== null}
                    style={({ pressed }) => ({
                      paddingHorizontal: 10, paddingVertical: 8,
                      borderRadius: 999, backgroundColor: colors.blue,
                      opacity: rfqBusyProductId !== null ? 0.5 : pressed ? 0.85 : 1,
                    })}
                    testID={`reorder-rfq-${suggestion.productId}`}
                  >
                    <T kind="caption" style={{ color: colors.onBlue }}>{rfqBusyProductId === suggestion.productId ? t("cart.sending") : t("cart.send")}</T>
                  </Pressable>
                ) : null}
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {home.proposal.action === "wait" ? (
        <View style={{ gap: space.sm }}>
          <Notice>{t("proposal.wait.reason")}</Notice>
          {home.plan.capabilities.includes("catalog") && onOpenCatalog ? <Button label={t("work.catalog")} tone="quiet" onPress={onOpenCatalog} /> : null}
        </View>
      ) : <ProposalBlock proposal={home.proposal} onPress={() => onOpenProposal(home.proposal)} />}
      {home.plan.capabilities.includes("update-stock") && onOpenStock ? <Button label={t("stock.open")} onPress={onOpenStock} testID="open-stock" /> : null}
      {onOpenCount ? <Button label="Record a physical stock count" tone="quiet" onPress={onOpenCount} testID="open-count" /> : null}
      {onOpenFunding ? <Button label="Continue funding onboarding" tone="quiet" onPress={onOpenFunding} testID="open-funding-task" /> : null}
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <T kind="caption" tone="muted">{t("home.queue")}</T>
          {home.tasks.length > 0 ? (
            <View style={{ minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 8, alignItems: "center", justifyContent: "center", backgroundColor: colors.blue }}>
              <T kind="caption" tone="chrome">{String(home.tasks.length)}</T>
            </View>
          ) : null}
        </View>
        {home.tasks.length === 0 ? (
          <MotionEnter>
            <Pan style={{ alignItems: "center", gap: 8, paddingVertical: 26 }}>
              <View style={{ width: 56, height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center", ...neonIconTile }}>
                <Ionicons name="file-tray-outline" size={26} color={colors.blue} />
              </View>
              <T kind="label">{t("home.empty.visual")}</T>
              <T kind="caption" tone="muted">{t("home.empty.hint")}</T>
            </Pan>
          </MotionEnter>
        ) : (
          <View style={{ gap: 10 }}>
            {home.tasks.map((task, index) => {
              const copy = taskCopy(task, t);
              const icon = task.module === "receive" ? "cube-outline" : task.module === "quotes" ? "chatbubbles-outline" : task.module === "tracking" || task.module === "code" ? "navigate-outline" : "bag-handle-outline";
              return (
                <MotionEnter key={task.id} index={index}>
                  <Pressable
                    testID={`task-${task.id}`}
                    accessibilityRole="button"
                    accessibilityLabel={copy.title}
                    onPress={() => onOpenTask(task)}
                    style={({ pressed }) => ({
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor: pressed ? colors.blue : colors.frame,
                      backgroundColor: colors.paperRaised,
                      padding: 14,
                      gap: 12,
                    })}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                      <View style={{ width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center", ...neonIconTile }}>
                        <Ionicons name={icon} size={20} color={colors.blue} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <T kind="label">{copy.title}</T>
                        <T kind="caption" tone="muted">{copy.detail}</T>
                      </View>
                      <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: colors.blue }}>
                        <Ionicons name="arrow-forward" size={16} color={colors.onBlue} />
                      </View>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <View style={{ flexDirection: "row", gap: 4, flex: 1 }}>
                        {[0, 1, 2].map((step) => (
                          <View key={step} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: step === 0 ? colors.blue : colors.lineSoft }} />
                        ))}
                      </View>
                      <T kind="caption" tone="muted">{task.status}</T>
                    </View>
                  </Pressable>
                </MotionEnter>
              );
            })}
          </View>
        )}
      </View>
    </Page>
  );
}

export function WorkSurface({
  workspace,
  home,
  onOpen,
  onOpenTask,
  testID = "screen-work",
}: {
  workspace: PhoneHome["plan"]["workspace"];
  home?: PhoneHome;
  onOpen: (path: "catalog" | "rfqs" | "quotes" | "orders" | "requests") => void;
  onOpenTask?: (task: PhoneTask) => void;
  testID?: string;
}) {
  const { t } = useLocale();
  const rows = workspace === "supplier"
    ? [{ id: "requests" as const, title: t("work.requests") }, { id: "orders" as const, title: t("work.orders") }]
    : workspace === "carrier-code"
      ? [{ id: "orders" as const, title: t("work.codes") }]
      : [
          { id: "catalog" as const, title: t("work.catalog") },
          { id: "rfqs" as const, title: t("work.rfqs") },
          { id: "quotes" as const, title: t("work.quotes") },
          { id: "orders" as const, title: t("work.orders") },
        ];
  return (
    <Page testID={testID}>
      <SurfaceHeader icon="briefcase-outline" title={t("nav.work")} subtitle={home?.plan.summary} />
      {home ? (
        <View style={{ gap: space.sm }}>
          <T kind="caption" tone="muted">{t("home.queue")}</T>
          {home.tasks.length ? (
            <View style={{ gap: 8 }}>
              {home.tasks.map((task, index) => {
                const copy = taskCopy(task, t);
                return (
                  <MotionEnter key={task.id} index={index}>
                    <ActionCard
                      icon={task.module === "receive" ? "cube-outline" : task.module === "quotes" ? "chatbubbles-outline" : "bag-handle-outline"}
                      title={copy.title}
                      detail={copy.detail}
                      onPress={() => onOpenTask?.(task)}
                    />
                  </MotionEnter>
                );
              })}
            </View>
          ) : (
            <MotionEnter>
              <EmptyCard icon="file-tray-outline" title={t("home.empty.visual")} hint={t("home.empty.hint")} />
            </MotionEnter>
          )}
        </View>
      ) : null}
      <T kind="caption" tone="muted">{t("work.open")}</T>
      <View style={{ gap: 8 }}>
        {rows.map((row, index) => (
          <MotionEnter key={row.id} index={index}>
            <ActionCard
              icon={row.id === "catalog" ? "grid-outline" : row.id === "rfqs" ? "document-text-outline" : row.id === "quotes" ? "chatbubbles-outline" : row.id === "orders" ? "receipt-outline" : "mail-unread-outline"}
              title={row.title}
              onPress={() => onOpen(row.id)}
              testID={`work-${row.id}`}
            />
          </MotionEnter>
        ))}
      </View>
    </Page>
  );
}

export function AlertsSurface({
  notifications,
  onMark,
  onOpen,
  refreshing,
  onRefresh,
  testID = "screen-alerts",
}: {
  notifications: PhoneNotification[];
  onMark: (id: string) => void;
  onOpen?: (notification: PhoneNotification) => void;
  refreshing?: boolean;
  onRefresh?: () => void;
  testID?: string;
}) {
  const { t } = useLocale();
  return (
    <Page testID={testID} refreshing={refreshing} onRefresh={onRefresh}>
      <SurfaceHeader icon="notifications-outline" title={t("alerts.title")} subtitle={notifications.length ? `${notifications.length}` : undefined} />
      {notifications.length === 0 ? (
        <MotionEnter>
          <EmptyCard icon="mail-open-outline" title={t("alerts.empty")} />
        </MotionEnter>
      ) : (
        <View style={{ gap: 8 }}>
          {notifications.map((note, index) => (
            <MotionEnter key={note.id} index={index}>
              <Pressable
                accessibilityRole={onOpen ? "button" : undefined}
                onPress={() => {
                  onOpen?.(note);
                  if (!note.readAt) onMark(note.id);
                }}
                style={({ pressed }) => ({
                  flexDirection: "row", alignItems: "flex-start", gap: 12,
                  borderRadius: 16, borderWidth: 1, borderColor: pressed ? colors.blue : colors.frame,
                  backgroundColor: colors.paperRaised, padding: 14,
                })}
              >
                <View style={{ marginTop: 5, width: 9, height: 9, borderRadius: 5, backgroundColor: note.readAt ? colors.line : colors.blue }} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T kind="label">{note.subject || note.type}</T>
                  {note.body ? <T kind="caption" tone="muted">{note.body}</T> : null}
                </View>
                {note.readAt ? null : <Ionicons name="checkmark-circle-outline" size={18} color={colors.blue} />}
              </Pressable>
            </MotionEnter>
          ))}
        </View>
      )}
    </Page>
  );
}

export function AccountSurface({
  account,
  capabilities,
  onSignOut,
  onOpenDesk,
  onDeleteAccount,
  testID = "screen-account",
}: {
  account: PhoneHome["account"];
  /** The plan's capabilities for this phone; labels come from i18n, checked against capabilities/matrix.json. */
  capabilities?: string[];
  onSignOut: () => void;
  onOpenDesk?: () => void;
  onDeleteAccount?: () => void;
  testID?: string;
}) {
  const { t, language, setLanguage } = useLocale();
  const [deleteArmed, setDeleteArmed] = useState(false);
  return (
    <Page testID={testID}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <View style={{ width: 60, height: 60, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.blue }}>
          <T kind="headline" style={{ color: colors.onBlue }}>{initialsFor(account.name || account.email || "HV")}</T>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="headline">{account.name || account.email || t("nav.account")}</T>
          <T kind="caption" tone="muted">{account.email || ""}</T>
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 14, borderWidth: 1, borderColor: colors.frame, backgroundColor: colors.paperRaised, paddingHorizontal: 14, paddingVertical: 12 }}>
        <Ionicons name="shield-checkmark-outline" size={18} color={colors.blue} />
        <T kind="caption" tone="muted">{`${t("account.role")}: ${account.role}`}</T>
      </View>
      {capabilities ? (
        <View style={{ gap: space.sm }} testID="account-device-capabilities">
          <T kind="caption" tone="muted">{t("account.device")}</T>
          {capabilities.length > 0
            ? capabilities.map((capability) => (
                <T key={capability} kind="body">{`• ${t(`capability.${capability}` as MessageKey)}`}</T>
              ))
            : <T kind="caption" tone="muted">{t("account.noCapabilities")}</T>}
          <T kind="caption" tone="muted">{t("account.deskOnly")}</T>
        </View>
      ) : null}
      <View style={{ gap: space.sm }}>
        <T kind="caption" tone="muted">{t("account.language")}</T>
        <View style={{ flexDirection: "row", gap: space.sm }}>
          <View style={{ flex: 1 }}><Button label={t("account.english")} tone={language === "en" ? "blue" : "quiet"} onPress={() => setLanguage("en")} testID="language-en" /></View>
          <View style={{ flex: 1 }}><Button label={t("account.arabic")} tone={language === "ar" ? "blue" : "quiet"} onPress={() => setLanguage("ar")} testID="language-ar" /></View>
        </View>
      </View>
      {onOpenDesk ? <Button label={t("action.openDesk")} tone="quiet" onPress={onOpenDesk} testID="open-desk" /> : null}
      <Button label={t("action.signOut")} tone="quiet" onPress={onSignOut} testID="sign-out" />

      {/* Apple 5.1.1(v): an account created in the app must be deletable in the
          app. Two deliberate taps, because this cannot be undone. */}
      {onDeleteAccount ? (
        <Pan style={{ gap: space.sm }}>
          <T kind="label" tone="muted">{t("account.delete")}</T>
          <T kind="caption" tone="muted">{t("account.deleteHint")}</T>
          {deleteArmed ? (
            <>
              <Button label={t("account.deleteConfirm")} tone="quiet" onPress={onDeleteAccount} testID="delete-account-confirm" />
              <Button label={t("action.cancel")} tone="quiet" onPress={() => setDeleteArmed(false)} testID="delete-account-cancel" />
            </>
          ) : (
            <Button label={t("account.delete")} tone="quiet" onPress={() => setDeleteArmed(true)} testID="delete-account" />
          )}
        </Pan>
      ) : null}
    </Page>
  );
}

export function CatalogSurface({
  products,
  query,
  onQuery,
  quantity,
  onQuantity,
  onRequest,
  busy,
  note,
  promotions = [],
  onOpenPromotion,
  imageOrigin,
  imageToken,
  review = false,
  canRequest = true,
  onOpenItem,
  testID = "screen-catalog",
}: {
  products: CatalogProduct[];
  onOpenItem?: (product: CatalogProduct) => void;
  query: string;
  onQuery: (value: string) => void;
  quantity: string;
  onQuantity: (value: string) => void;
  onRequest: (productId: string) => void;
  busy?: boolean;
  note?: string;
  promotions?: BundlePromotion[];
  onOpenPromotion?: (promotion: BundlePromotion) => void;
  imageOrigin?: string | null;
  imageToken?: string | null;
  /** Review gallery only: fixtures may carry their own static https image. */
  review?: boolean;
  canRequest?: boolean;
  testID?: string;
}) {
  const { t, language } = useLocale();
  const arabic = language === "ar";
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const categories = [...new Set(products.map((product) => product.category))];
  const category = selectedCategory && categories.includes(selectedCategory) ? selectedCategory : null;
  const visibleProducts = category ? products.filter((product) => product.category === category) : products;
  return (
    <Page testID={testID}>
      <T kind="title">{t("catalog.title")}</T>
      {promotions.length ? <T kind="caption" tone="muted">{t("catalog.promotions")}</T> : null}
      {promotions.length ? <View style={{ gap: space.sm }}>
        {promotions.map((promo) => (
          <Pan key={promo.id} style={{ gap: space.md }}>
            <T kind="headline">{arabic ? promo.titleAr : promo.titleEn}</T>
            <T kind="body" tone="muted">{arabic ? promo.detailAr : promo.detailEn}</T>
            <Button
              label={t("catalog.request")}
              tone="blue"
              onPress={() => (onOpenPromotion ? onOpenPromotion(promo) : products[0] ? onRequest(products[0].id) : undefined)}
              disabled={busy || (!onOpenPromotion && products.length === 0)}
              testID={`promo-${promo.id}`}
            />
          </Pan>
        ))}
      </View> : null}
      <Field label={t("catalog.search")} value={query} onChangeText={onQuery} />
      {categories.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
          {[null, ...categories].map((value) => {
            const selected = category === value;
            return (
              <Pressable
                key={value ?? "all"}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => setSelectedCategory(value)}
                style={{ minHeight: 38, justifyContent: "center", borderRadius: 20, paddingHorizontal: space.md, backgroundColor: selected ? colors.paperRaised : colors.card, borderWidth: 1, borderColor: selected ? colors.blue : colors.frame }}
              >
                <T kind="caption" style={{ color: selected ? colors.ink : colors.muted }}>{value ?? t("catalog.all")}</T>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}
      {canRequest ? <Field label={t("catalog.quantity")} value={quantity} onChangeText={onQuantity} keyboardType="number-pad" /> : <Notice>{t("catalog.browseOnly")}</Notice>}
      {note ? <Notice tone="danger">{note}</Notice> : null}
      {products.length === 0 ? (
        <MotionEnter>
          <Notice>{t("catalog.empty")}</Notice>
        </MotionEnter>
      ) : (
        <View style={{ gap: space.sm }}>
          {visibleProducts.map((product, index) => (
            <ScrollReveal key={product.id}>
              <CatalogItem
                product={product}
                imageOrigin={imageOrigin}
                imageToken={imageToken}
                review={review}
                onOpen={onOpenItem ? () => onOpenItem(product) : undefined}
                onRequest={canRequest && !busy ? () => onRequest(product.id) : undefined}
              />
            </ScrollReveal>
          ))}
        </View>
      )}
    </Page>
  );
}

function CatalogItem({ product, imageOrigin, imageToken, review = false, onRequest, onOpen }: {
  product: CatalogProduct;
  imageOrigin?: string | null;
  imageToken?: string | null;
  review?: boolean;
  onRequest?: () => void;
  onOpen?: () => void;
}) {
  const { t } = useLocale();
  const [imageFailed, setImageFailed] = useState(false);
  const staticUrl = product.images?.[0];
  const source = review && staticUrl && staticUrl.startsWith("https://www.hotelsvendors.com/")
    ? { uri: staticUrl }
    : buyerImageSource(product.images?.[0], imageOrigin, imageToken);
  return (
    <Pressable
      testID={`catalog-${product.id}`}
      accessibilityRole={onOpen ? "button" : undefined}
      accessibilityLabel={product.name}
      onPress={onOpen}
      disabled={!onOpen}
      style={({ pressed }) => ({ borderWidth: 1, borderColor: pressed ? colors.blue : colors.frame, borderRadius: 16, backgroundColor: colors.card, padding: space.sm, gap: space.sm })}
    >
      <View style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}>
        <View style={{ width: 104, height: 104, borderRadius: 10, overflow: "hidden", backgroundColor: colors.paperMid, alignItems: "center", justifyContent: "center" }}>
          {source && !imageFailed ? <Image source={source} resizeMode="cover" onError={() => setImageFailed(true)} style={{ width: 104, height: 104 }} /> : <T kind="caption" tone="muted">{t("catalog.noPhoto")}</T>}
        </View>
        <View style={{ flex: 1, gap: space.xs }}>
          <T kind="headline">{product.name}</T>
          <T kind="caption" tone="muted">{`${product.category} · ${product.unitOfMeasure}`}</T>
          <T kind="caption" tone="muted">{t("catalog.anonymousShort")}</T>
        </View>
      </View>
      {onRequest ? <Button label={t("catalog.request")} onPress={onRequest} testID={`request-${product.id}`} /> : null}
    </Pressable>
  );
}

export function QuotesSurface({ quotes, requestName, testID = "screen-quotes" }: { quotes: RecordedQuote[]; requestName?: string; testID?: string }) {
  const { t } = useLocale();
  const span = recordedQuoteSpan(quotes);
  return (
    <Page testID={testID}>
      <T kind="title">{t("quotes.title")}</T>
      {requestName ? <T kind="caption" tone="muted">{requestName}</T> : null}
      <Notice>{t("quotes.desk")}</Notice>
      {span ? (
        <View style={{ gap: space.sm }}>
          <Status label={t("quotes.span")} tone="blue" />
          <T kind="hero">{`${span.low.unitPrice} ${span.low.currency}`}</T>
          <T kind="body" tone="muted">{`${span.low.reference} · ${span.count}`}</T>
          <T kind="caption" tone="muted">{t("quotes.note")}</T>
        </View>
      ) : <Notice>{t(requestName ? "quotes.emptyForRequest" : "quotes.empty")}</Notice>}
      {quotes.length ? (
        <View style={{ gap: space.sm }}>
          {quotes.map((quote) => {
            const total = recordedTotalCost(quote);
            const facts = [
              quote.quantity !== undefined ? `${t("quotes.quantity")}: ${quote.quantity}` : null,
              quote.deliveryFee !== undefined ? `${t("quotes.delivery")}: ${quote.deliveryFee} ${quote.currency}` : null,
              quote.taxAmount !== undefined ? `${t("quotes.tax")}: ${quote.taxAmount} ${quote.currency}` : null,
              quote.leadTimeDays !== undefined && quote.leadTimeDays !== null ? `${t("quotes.lead")}: ${quote.leadTimeDays} ${t("quotes.days")}` : null,
            ].filter(Boolean) as string[];
            return (
              <View key={quote.reference} style={{ backgroundColor: colors.card, borderColor: colors.frame, borderWidth: 1, borderRadius: 16, padding: space.md, gap: space.xs }}>
                <T kind="headline">{quote.reference}</T>
                {quote.productName ? <T kind="caption" tone="muted">{quote.productName}</T> : null}
                <T kind="body">{`${quote.unitPrice} ${quote.currency} ${t("quotes.unit")}`}</T>
                {facts.map((fact) => <T key={fact} kind="caption" tone="muted">{fact}</T>)}
                <T kind="caption" tone="muted">{`${t("quotes.total")}: ${total !== null ? `${total} ${quote.currency}` : t("quotes.totalIncomplete")}`}</T>
              </View>
            );
          })}
        </View>
      ) : null}
    </Page>
  );
}

export function OrdersSurface({
  orders,
  onOpen,
  testID = "screen-orders",
}: {
  orders: PhoneOrder[];
  onOpen: (id: string) => void;
  testID?: string;
}) {
  const { t } = useLocale();
  return (
    <Page testID={testID}>
      <T kind="title">{t("orders.title")}</T>
      {orders.length === 0 ? (
        <MotionEnter>
          <Notice>{t("orders.empty")}</Notice>
        </MotionEnter>
      ) : (
        <Group>
          {orders.map((order, index) => (
            <MotionEnter key={order.id} index={index}>
              <Row
                title={order.orderNumber}
                detail={[orderStatusLabel(order.status, t), order.supplierName, order.paymentGuaranteeReference ? `${t("orders.guarantee")} ${order.paymentGuaranteeReference}` : null].filter(Boolean).join(" · ")}
                onPress={() => onOpen(order.id)}
                hairline={index < orders.length - 1}
                testID={`order-${order.id}`}
              />
            </MotionEnter>
          ))}
        </Group>
      )}
      <Notice>{orders.some((order) => order.supplierName) ? t("orders.identity") : t("orders.sealed")}</Notice>
    </Page>
  );
}

export function TrackingSurface({
  detail,
  codeEntry,
  onCode,
  onConfirm,
  canConfirm = true,
  note,
  testID = "screen-tracking",
}: {
  detail: PhoneOrderDetail;
  codeEntry: string;
  onCode: (value: string) => void;
  onConfirm: () => void;
  canConfirm?: boolean;
  note?: string;
  testID?: string;
}) {
  const { t } = useLocale();
  const stage = procurementStageFromStatus(detail.status);
  return (
    <Page testID={testID}>
      <T kind="caption" tone="muted">{t("tracking.referred")}</T>
      <T kind="title">{detail.orderNumber}</T>
      <MotionEnter key={`status-${detail.status}`}>
        <Status label={orderStatusLabel(detail.status, t)} tone="blue" />
      </MotionEnter>
      <ProcurementStageRail key={`stage-${stage}`} stage={stage} />
      <Pan>
        <CheckpointRail checkpoints={detail.checkpoints} orderStatus={detail.status} />
      </Pan>
      <Notice>{t("tracking.portal")}</Notice>
      {detail.deliveryCode.available ? (
        <Pan style={{ gap: space.md }}>
          <T kind="caption" tone="muted">{t("tracking.code")}</T>
          <T kind="hero">{detail.deliveryCode.code}</T>
          {detail.deliveryCode.confirmedAt ? <Status label={t("tracking.confirm")} tone="green" /> : canConfirm ? (
            <>
              <Field label={t("tracking.enter")} value={codeEntry} onChangeText={onCode} keyboardType="number-pad" maxLength={6} />
              <Button label={t("tracking.confirm")} onPress={onConfirm} testID="confirm-code" />
            </>
          ) : null}
        </Pan>
      ) : <Notice>{t("tracking.unavailable")}</Notice>}
      {note ? <Notice tone="danger">{note}</Notice> : null}
    </Page>
  );
}

function workspaceTitle(workspace: PhoneHome["plan"]["workspace"]): MessageKey {
  if (workspace === "supplier") return "workspace.supplier.title";
  if (workspace === "carrier-code") return "workspace.carrier.title";
  if (workspace === "desk") return "workspace.desk.title";
  return "workspace.hotel.title";
}

function taskCopy(task: PhoneTask, t: (key: MessageKey) => string) {
  if (task.module === "quotes") return { title: t("work.quotes"), detail: `${t("fact.responses")} ${task.amount ?? 0}` };
  if (task.module === "receive") return { title: task.title, detail: `${t("fact.remaining")} ${task.amount ?? 0}` };
  if (task.module === "respond") return { title: task.title, detail: `${t("fact.quantity")} ${task.amount ?? 0}` };
  if (task.module === "tracking" || task.module === "code") return { title: task.title, detail: t("tracking.referred") };
  return { title: task.title, detail: task.detail };
}

/**
 * Desk handoff for accounts whose work stays in the browser (administrator,
 * carrier, funder, department head, and any role with no phone workspace).
 *
 * The earlier version was three stacked lines: a title, a URL and a button.
 * With no structure, no boundary record and no identity, it read as a
 * placeholder — the owner rejected it on sight (2026-12-26). It now uses the
 * same surface grammar as the rest of HOVIN: a header tile, one dark pan for
 * where the work continues, one ivory pan for the boundaries the server
 * actually enforces, and the two actions. Nothing here is invented: the
 * boundaries are the `withheld` list the server returned with this plan.
 */
export function DeskSurface({
  deskPath,
  onOpen,
  onSignOut,
  title,
  summary,
  withheld = [],
  testID = "screen-desk",
}: {
  deskPath: string;
  onOpen: () => void;
  onSignOut?: () => void;
  /** Server plan title, e.g. "Network desk". Falls back to the generic label. */
  title?: string;
  /** Server plan summary, written for this role. */
  summary?: string;
  /** Server plan `withheld` list — what this role never does on a phone. */
  withheld?: string[];
  testID?: string;
}) {
  const { t } = useLocale();
  const heading = title?.trim() || t("workspace.desk.title");
  const body = summary?.trim() || t("workspace.desk.summary");
  const address = `hotelsvendors.com${deskPath.startsWith("/") ? deskPath : `/${deskPath}`}`;

  return (
    <Page testID={testID}>
      <SurfaceHeader icon="shield-checkmark-outline" title={heading} subtitle={t("desk.kicker")} />

      <Pan style={{ gap: space.md }}>
        <T kind="label" tone="muted">{t("desk.whereTitle")}</T>
        <T kind="body">{body}</T>
        <View style={{ height: 1, backgroundColor: colors.lineSoft }} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Ionicons name="globe-outline" size={16} color={colors.blue} />
          <T kind="caption" tone="muted">{address}</T>
        </View>
        <Button label={t("action.openDesk")} onPress={onOpen} testID="desk-open" />
      </Pan>

      {withheld.length > 0 ? (
        <Pan style={{ gap: space.sm }}>
          <T kind="label" tone="muted">{t("desk.boundaryTitle")}</T>
          {withheld.map((line) => (
            <View key={line} style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
              <Ionicons name="lock-closed-outline" size={14} color={colors.mutedOnWhite} style={{ marginTop: 3 }} />
              <View style={{ flex: 1 }}>
                <T kind="caption" tone="muted">{line}</T>
              </View>
            </View>
          ))}
        </Pan>
      ) : null}

      {onSignOut ? <Button label={t("action.signOut")} tone="quiet" onPress={onSignOut} testID="sign-out" /> : null}
    </Page>
  );
}

export function ReceiveSurface({
  orderNumber,
  lines,
  onChange,
  photoReady,
  onPhoto,
  onSubmit,
  note,
  ambientTemperatureC = "",
  onAmbientTemperature,
  gpsStampText,
  onCaptureGps,
  testID = "screen-receive",
}: {
  orderNumber: string;
  lines: Array<{ id: string; name: string; remaining: number; received: string; accepted: string; reason: string; notes: string; batchNumber?: string; expiryDate?: string; temperatureC?: string; requiresTemperature?: boolean; temperatureRequirement?: string | null }>;
  onChange: (id: string, field: "received" | "accepted" | "reason" | "notes" | "batchNumber" | "expiryDate" | "temperatureC", value: string) => void;
  photoReady: boolean;
  onPhoto: () => void;
  onSubmit: () => void;
  note?: string;
  ambientTemperatureC?: string;
  onAmbientTemperature?: (value: string) => void;
  gpsStampText?: string | null;
  onCaptureGps?: () => void;
  testID?: string;
}) {
  const { t } = useLocale();
  return (
    <Page testID={testID}>
      <T kind="caption" tone="muted">{t("receive.title")}</T>
      <T kind="title">{orderNumber}</T>
      <ProcurementStageRail stage="delivery" />
      {onAmbientTemperature ? <Field label="Ambient temperature (°C)" value={ambientTemperatureC} onChangeText={onAmbientTemperature} keyboardType="numbers-and-punctuation" testID="ambient-temp" /> : null}
      {onCaptureGps ? <Button label={gpsStampText ? `Location captured: ${gpsStampText}` : "Capture delivery location (required)"} tone={gpsStampText ? "quiet" : "blue"} onPress={onCaptureGps} testID="gps-stamp" /> : null}
      {lines.map((line, index) => (
        <MotionEnter key={line.id} index={index}>
          <View style={{ gap: space.sm }}>
            <T kind="headline">{line.name}</T>
            <T kind="body" tone="muted">{`${t("fact.remaining")} ${line.remaining}`}</T>
            <Field label={t("receive.received")} value={line.received} onChangeText={(value) => onChange(line.id, "received", value)} keyboardType="number-pad" />
            <Field label={t("receive.accepted")} value={line.accepted} onChangeText={(value) => onChange(line.id, "accepted", value)} keyboardType="number-pad" />
            <Field label="Batch number (optional)" value={line.batchNumber ?? ""} onChangeText={(value) => onChange(line.id, "batchNumber", value)} />
            <Field label="Expiry date (YYYY-MM-DD, optional)" value={line.expiryDate ?? ""} onChangeText={(value) => onChange(line.id, "expiryDate", value)} keyboardType="numbers-and-punctuation" />
            {line.requiresTemperature ? <Field label={`Temperature (°C)${line.temperatureRequirement ? ` · ${line.temperatureRequirement}` : ""}`} value={line.temperatureC ?? ""} onChangeText={(value) => onChange(line.id, "temperatureC", value)} keyboardType="numbers-and-punctuation" testID={`line-temp-${line.id}`} /> : null}
            <Field label={t("receive.reason")} value={line.reason} onChangeText={(value) => onChange(line.id, "reason", value)} />
            <Field label={t("receive.notes")} value={line.notes} onChangeText={(value) => onChange(line.id, "notes", value)} />
          </View>
        </MotionEnter>
      ))}
      <Button label={photoReady ? t("receive.photoHeld") : t("receive.photo")} tone={photoReady ? "quiet" : "chrome"} onPress={onPhoto} testID="receipt-photo" />
      {note ? <Notice tone={note === t("receive.saved") || note === t("receive.queued") ? "paper" : "danger"}>{note}</Notice> : null}
      <Button label={t("receive.record")} onPress={onSubmit} testID="record-receipt" />
    </Page>
  );
}

export function SignInSurface({ onSignIn, failed, testID = "screen-sign-in" }: { onSignIn: () => void; failed?: boolean; testID?: string }) {
  const { t } = useLocale();
  return (
    <FieldShade testID={testID} style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: space.lg, paddingTop: space.xl + 8, paddingBottom: space.md }}>
        <Wordmark width={132} />
      </View>
      <View style={{ flex: 1, paddingHorizontal: space.lg, paddingBottom: space.xl, justifyContent: "center" }}>
        <Pan style={{ gap: space.md }}>
          {failed ? <Notice tone="danger">{t("signin.failed")}</Notice> : null}
          <Button label={t("action.signIn")} onPress={onSignIn} testID="sign-in" />
        </Pan>
      </View>
    </FieldShade>
  );
}

/** The owner's HOVIN receiving reference, expressed as the last workflow step. */
const receivingStages = [
  "receive.stage.identify",
  "receive.stage.inspect",
  "receive.stage.evidence",
  "receive.stage.confirm",
  "receive.stage.handoff",
] as const;

function ReceivingStageRail() {
  const { t } = useLocale();
  return (
    <View style={{ gap: space.sm }} accessibilityRole="summary">
      <View style={{ flexDirection: "row", gap: 4 }}>
        {receivingStages.map((key, index) => (
          <View key={key} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: index === receivingStages.length - 1 ? colors.blue : colors.lineSoft }} />
        ))}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {receivingStages.map((key, index) => (
          <T key={key} kind="caption" tone={index === receivingStages.length - 1 ? "ink" : "muted"}
            style={{ flex: 1, textAlign: index === 0 ? "left" : index === receivingStages.length - 1 ? "right" : "center" }}>
            {t(key)}
          </T>
        ))}
      </View>
    </View>
  );
}

export function HandoffSurface({ queued = 0, onOpenDesk, testID = "screen-handoff" }: {
  queued?: number;
  onOpenDesk?: () => void;
  testID?: string;
}) {
  const { t } = useLocale();
  return (
    <Page testID={testID}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 46, height: 46, borderRadius: 15, alignItems: "center", justifyContent: "center", ...neonIconTile }}>
          <Ionicons name="swap-horizontal" size={22} color={colors.blue} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <T kind="headline">{t("nav.handoff")}</T>
          <T kind="caption" tone="muted">{`${t("receive.stage.handoff")} · 05`}</T>
        </View>
      </View>

      <ReceivingStageRail />

      {queued > 0 ? <Notice tone="special">{`${queued} · ${t("handoff.queued")}`}</Notice> : null}

      <Pan style={{ gap: space.md }}>
        <T kind="label" tone="muted">{t("handoff.nextOwner")}</T>
        <T kind="body">{t("handoff.body")}</T>
        <View style={{ height: 1, backgroundColor: colors.lineSoft }} />
        <T kind="caption" tone="muted">{t("handoff.emptyHint")}</T>
        {onOpenDesk ? <Button label={t("action.openDesk")} tone="blue" onPress={onOpenDesk} testID="handoff-open-desk" /> : null}
      </Pan>

      <View testID="handoff-empty">
        <Pan style={{ alignItems: "center", gap: 8, paddingVertical: 26 }}>
          <View style={{ width: 56, height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center", ...neonIconTile }}>
            <Ionicons name="swap-horizontal-outline" size={26} color={colors.blue} />
          </View>
          <T kind="label">{t("handoff.empty")}</T>
        </Pan>
      </View>
    </Page>
  );
}

export function ConfigSurface({ testID = "screen-config" }: { testID?: string }) {
  const { t } = useLocale();
  return (
    <View testID={testID} style={{ flex: 1, backgroundColor: colors.paper, padding: space.lg, justifyContent: "center", gap: space.md }}>
      <T kind="title">{t("config.title")}</T>
      <T kind="body">{t("config.body")}</T>
    </View>
  );
}
