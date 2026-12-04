import { useState, type ReactNode } from "react";
import { Image, ImageBackground, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { CatalogProduct, PhoneHome, PhoneNotification, PhoneOrder, PhoneOrderDetail, PhoneProposal, PhoneTask, ReorderSuggestion } from "../api/hovin";
import { recordedQuoteSpan, type RecordedQuote } from "../intelligence/quotes";
import { useLocale } from "../i18n";
import type { MessageKey } from "../i18n/messages";
import {
  CheckpointRail,
  MotionEnter,
  ProcurementStageRail,
  procurementStageFromStatus,
} from "../motion";
import { colors, space } from "../theme";
import { buyerImageSource } from "../catalog/buyerImage";
import { FieldShade } from "../components/FieldShade";
import { Button, Field, Group, Notice, Pan, Row, Status, T, Wordmark, factLabel } from "../components/ui";
import { type BundlePromotion } from "../market/commodities";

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
  return (
    <FieldShade style={{ flex: 1 }} testID={testID}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: space.lg, paddingTop: space.md + 4, paddingBottom: space.xl + 12, gap: 18 }}
        style={{ flex: 1, backgroundColor: "transparent" }}
        showsVerticalScrollIndicator={false}
        refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.ink} /> : undefined}
      >
        {children}
      </ScrollView>
    </FieldShade>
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
      <View style={{ width: 46, height: 46, borderRadius: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.iceWash, borderWidth: 1, borderColor: colors.frame }}>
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
      <View style={{ width: 56, height: 56, borderRadius: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.iceWash, borderWidth: 1, borderColor: colors.frame }}>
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
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: "row", alignItems: "center", gap: 12,
        borderRadius: 0, borderWidth: 1,
        borderColor: pressed ? colors.blue : colors.frame,
        backgroundColor: colors.paperRaised, padding: 14,
      })}
    >
      <View style={{ width: 42, height: 42, borderRadius: 0, alignItems: "center", justifyContent: "center", backgroundColor: accent ? colors.blue : colors.iceWash }}>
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
  tone = "white",
}: {
  proposal: PhoneProposal;
  onPress: () => void;
  tone?: "dark" | "white";
}) {
  const { t } = useLocale();
  const title = t(`proposal.${proposal.action}.title` as MessageKey);
  return (
    <Pan tone={tone} style={{ gap: space.md }}>
      <T kind="title">{title}</T>
      {proposal.evidence.length ? (
        <View style={{ gap: 8 }}>
          {proposal.evidence.map((fact) => (
            <View key={`${fact.key}-${fact.value}`} style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: space.md }}>
              <T kind="label" tone="muted">{t(factLabel(fact.key))}</T>
              <T kind="headline">{fact.value}</T>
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
  onOpenAssistant,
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
  onOpenCatalog?: () => void;
  onOpenAssistant?: () => void;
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
      <View style={{ borderRadius: 0, overflow: "hidden", backgroundColor: colors.paperRaised }}>
        <ImageBackground source={require("../../assets/receiving-field.jpg")} style={{ minHeight: 224, justifyContent: "flex-end" }} imageStyle={{ opacity: 0.9 }}>
          <LinearGradient colors={[colors.scrimTop, colors.scrimMid, colors.scrimBottom]} style={{ paddingHorizontal: 18, paddingTop: 40, paddingBottom: 16, gap: 6 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <View style={{ width: 32, height: 32, borderRadius: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.iceWash }}>
                <Ionicons name="scan-outline" size={18} color={colors.blue} />
              </View>
              <T kind="caption" tone="muted">{t("home.hero.eyebrow")}</T>
            </View>
            <T kind="headline">{t("home.hero.title")}</T>
            <T kind="caption" tone="muted">{t("home.hero.motif")}</T>
            <T kind="caption" tone="muted">{`${t(workspaceTitle(home.plan.workspace))} · ${home.account.name || home.account.email || home.account.role}`}</T>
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
          <View key={labelKey} style={{ flex: 1, gap: 4, paddingVertical: 14, paddingHorizontal: 12, borderRadius: 0, backgroundColor: colors.paperRaised, borderWidth: 1, borderColor: colors.frame }}>
            <Ionicons name={icon} size={18} color={colors.blue} />
            <T kind="title">{String(value)}</T>
            <T kind="caption" tone="muted">{t(labelKey)}</T>
          </View>
        ))}
      </View>
      {onOpenAssistant ? (
        <Pressable
          onPress={onOpenAssistant}
          style={({ pressed }) => ({
            flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 0,
            borderWidth: 1, borderColor: pressed ? colors.blue : colors.frame,
            backgroundColor: colors.iceWash, padding: 14,
          })}
        >
          <View style={{ width: 42, height: 42, borderRadius: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.blue }}>
            <Ionicons name="sparkles" size={20} color={colors.onBlue} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <T kind="label">{t("home.ask.title")}</T>
            <T kind="caption" tone="muted">{t("home.ask.subtitle")}</T>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>
      ) : null}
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
              <Pressable
                key={suggestion.productId}
                onPress={() => onOpenCatalog?.()}
                style={({ pressed }) => ({
                  flexDirection: "row", alignItems: "center", gap: 12,
                  borderRadius: 0, borderWidth: 1,
                  borderColor: pressed ? colors.blue : colors.frame,
                  backgroundColor: colors.paperRaised, padding: 12,
                })}
              >
                <View style={{ width: 40, height: 40, borderRadius: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.iceWash }}>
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
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      {home.credit ? (
        <Pan style={{ gap: space.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <T kind="caption" tone="muted">{t("home.credit.title")}</T>
            <Status label={t("home.credit.approved")} tone="green" />
          </View>
          <T kind="headline">{`${home.credit.available.toLocaleString()} EGP`}</T>
          <T kind="caption" tone="muted">{`${t("home.credit.available")} · ${t("home.credit.limit")} ${home.credit.limit.toLocaleString()} EGP · ${t("home.credit.used")} ${home.credit.used.toLocaleString()} EGP`}</T>
        </Pan>
      ) : null}
      {home.proposal.action === "wait" ? (
        <View style={{ gap: space.sm }}>
          <Notice>{t("proposal.wait.reason")}</Notice>
          {home.plan.capabilities.includes("catalog") && onOpenCatalog ? <Button label={t("work.catalog")} tone="quiet" onPress={onOpenCatalog} /> : null}
        </View>
      ) : <ProposalBlock tone="white" proposal={home.proposal} onPress={() => onOpenProposal(home.proposal)} />}
      <View style={{ gap: space.sm }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <T kind="caption" tone="muted">{t("home.queue")}</T>
          {home.tasks.length > 0 ? (
            <View style={{ minWidth: 24, height: 24, borderRadius: 0, paddingHorizontal: 8, alignItems: "center", justifyContent: "center", backgroundColor: colors.blue }}>
              <T kind="caption" tone="chrome">{String(home.tasks.length)}</T>
            </View>
          ) : null}
        </View>
        {home.tasks.length === 0 ? (
          <MotionEnter>
            <Pan style={{ alignItems: "center", gap: 8, paddingVertical: 26 }}>
              <View style={{ width: 56, height: 56, borderRadius: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.iceWash, borderWidth: 1, borderColor: colors.frame }}>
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
                    onPress={() => onOpenTask(task)}
                    style={({ pressed }) => ({
                      borderRadius: 0,
                      borderWidth: 1,
                      borderColor: pressed ? colors.blue : colors.frame,
                      backgroundColor: colors.paperRaised,
                      padding: 14,
                      gap: 12,
                    })}
                  >
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                      <View style={{ width: 42, height: 42, borderRadius: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.iceWash }}>
                        <Ionicons name={icon} size={20} color={colors.blue} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <T kind="label">{copy.title}</T>
                        <T kind="caption" tone="muted">{copy.detail}</T>
                      </View>
                      <View style={{ width: 30, height: 30, borderRadius: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.blue }}>
                        <Ionicons name="arrow-forward" size={16} color={colors.onBlue} />
                      </View>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <View style={{ flexDirection: "row", gap: 4, flex: 1 }}>
                        {[0, 1, 2].map((step) => (
                          <View key={step} style={{ flex: 1, height: 4, borderRadius: 0, backgroundColor: step === 0 ? colors.blue : colors.lineSoft }} />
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
              {home.tasks.map((task) => {
                const copy = taskCopy(task, t);
                return (
                  <ActionCard
                    key={task.id}
                    icon={task.module === "receive" ? "cube-outline" : task.module === "quotes" ? "chatbubbles-outline" : "bag-handle-outline"}
                    title={copy.title}
                    detail={copy.detail}
                    onPress={() => onOpenTask?.(task)}
                  />
                );
              })}
            </View>
          ) : <EmptyCard icon="file-tray-outline" title={t("home.empty.visual")} hint={t("home.empty.hint")} />}
        </View>
      ) : null}
      <T kind="caption" tone="muted">{t("work.open")}</T>
      <View style={{ gap: 8 }}>
        {rows.map((row) => (
          <ActionCard
            key={row.id}
            icon={row.id === "catalog" ? "grid-outline" : row.id === "rfqs" ? "document-text-outline" : row.id === "quotes" ? "chatbubbles-outline" : row.id === "orders" ? "receipt-outline" : "mail-unread-outline"}
            title={row.title}
            onPress={() => onOpen(row.id)}
            testID={`work-${row.id}`}
          />
        ))}
      </View>
    </Page>
  );
}

export function AlertsSurface({
  notifications,
  onMark,
  refreshing,
  onRefresh,
  testID = "screen-alerts",
}: {
  notifications: PhoneNotification[];
  onMark: (id: string) => void;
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
                onPress={note.readAt ? undefined : () => onMark(note.id)}
                style={({ pressed }) => ({
                  flexDirection: "row", alignItems: "flex-start", gap: 12,
                  borderRadius: 0, borderWidth: 1, borderColor: pressed ? colors.blue : colors.frame,
                  backgroundColor: colors.paperRaised, padding: 14,
                })}
              >
                <View style={{ marginTop: 5, width: 9, height: 9, borderRadius: 0, backgroundColor: note.readAt ? colors.line : colors.blue }} />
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
  onSignOut,
  testID = "screen-account",
}: {
  account: PhoneHome["account"];
  onSignOut: () => void;
  testID?: string;
}) {
  const { t, language, setLanguage } = useLocale();
  return (
    <Page testID={testID}>
      <SurfaceHeader icon="person-circle-outline" title={account.name || account.email || t("nav.account")} subtitle={account.email || undefined} />
      <Pan style={{ gap: space.sm }}>
        <T kind="caption" tone="muted">{t("account.workspace")}</T>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Ionicons name="shield-checkmark-outline" size={18} color={colors.blue} />
          <T kind="label">{account.role}</T>
        </View>
        <T kind="caption" tone="muted">{t("account.workspaceHint")}</T>
      </Pan>
      <View style={{ gap: space.sm }}>
        <T kind="caption" tone="muted">{t("account.language")}</T>
        <View style={{ flexDirection: "row", gap: space.sm }}>
          <View style={{ flex: 1 }}><Button label={t("account.english")} tone={language === "en" ? "blue" : "quiet"} onPress={() => setLanguage("en")} testID="language-en" /></View>
          <View style={{ flex: 1 }}><Button label={t("account.arabic")} tone={language === "ar" ? "blue" : "quiet"} onPress={() => setLanguage("ar")} testID="language-ar" /></View>
        </View>
      </View>
      <Button label={t("action.signOut")} tone="quiet" onPress={onSignOut} testID="sign-out" />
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
                style={{ minHeight: 38, justifyContent: "center", borderRadius: 0, paddingHorizontal: space.md, backgroundColor: selected ? colors.cardWhite : colors.card, borderWidth: 1, borderColor: selected ? colors.cardWhite : colors.frame }}
              >
                <T kind="caption" style={{ color: selected ? colors.inkOnWhite : colors.ink }}>{value ?? t("catalog.all")}</T>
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
            <MotionEnter key={product.id} index={index}>
              <CatalogItem
                product={product}
                imageOrigin={imageOrigin}
                imageToken={imageToken}
                onOpen={onOpenItem ? () => onOpenItem(product) : undefined}
                onRequest={canRequest && !busy ? () => onRequest(product.id) : undefined}
              />
            </MotionEnter>
          ))}
        </View>
      )}
    </Page>
  );
}

function CatalogItem({ product, imageOrigin, imageToken, onRequest, onOpen }: {
  product: CatalogProduct;
  imageOrigin?: string | null;
  imageToken?: string | null;
  onRequest?: () => void;
  onOpen?: () => void;
}) {
  const { t } = useLocale();
  const [imageFailed, setImageFailed] = useState(false);
  const source = buyerImageSource(product.images?.[0], imageOrigin, imageToken);
  return (
    <Pressable testID={`catalog-${product.id}`} onPress={onOpen} disabled={!onOpen} style={({ pressed }) => ({ borderWidth: 1, borderColor: pressed ? colors.blue : colors.frame, borderRadius: 0, backgroundColor: colors.card, padding: space.sm, gap: space.sm })}>
      <View style={{ flexDirection: "row", gap: space.md, alignItems: "center" }}>
        <View style={{ width: 104, height: 104, borderRadius: 0, overflow: "hidden", backgroundColor: colors.paperMid, alignItems: "center", justifyContent: "center" }}>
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
        <Group>
          {quotes.map((quote, index) => (
            <Row key={quote.reference} title={quote.reference} detail={`${quote.unitPrice} ${quote.currency}`} hairline={index < quotes.length - 1} />
          ))}
        </Group>
      ) : null}
    </Page>
  );
}

function orderOperationalLabel(order: PhoneOrder, t: (key: MessageKey) => string) {
  if (order.invoiceIssued && order.paymentGuaranteed) return t("orders.state.invoiceReady");
  if (order.paymentGuaranteed) return t("orders.state.guaranteed");
  if (order.status === "DELIVERED" || order.status === "PARTIALLY_DELIVERED") return t("orders.state.deliveryRecorded");
  if (order.status === "IN_TRANSIT") return t("orders.state.inTransit");
  if (order.status === "CONFIRMED") return t("orders.state.confirmed");
  if (order.status === "PENDING_APPROVAL") return t("orders.state.pendingApproval");
  return order.status;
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
      <T kind="caption" tone="muted">{t("orders.subtitle")}</T>
      {orders.length === 0 ? (
        <MotionEnter>
          <EmptyCard icon="receipt-outline" title={t("orders.empty")} />
        </MotionEnter>
      ) : (
        <View style={{ gap: space.sm }}>
          {orders.map((order, index) => {
            const op = orderOperationalLabel(order, t);
            return (
              <MotionEnter key={order.id} index={index}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => onOpen(order.id)}
                  testID={`order-${order.id}`}
                  style={({ pressed }) => ({
                    borderRadius: 0, borderWidth: 1, borderColor: pressed ? colors.blue : colors.frame,
                    backgroundColor: colors.paperRaised, padding: space.md, gap: space.sm,
                  })}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: space.sm }}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <T kind="headline">{order.orderNumber}</T>
                      <T kind="caption" tone="muted">{order.supplierName ? `${order.status} · ${order.supplierName}` : order.status}</T>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                  </View>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                    <Status label={op} tone={order.invoiceIssued ? "green" : order.paymentGuaranteed ? "blue" : "muted"} />
                    {order.paymentGuaranteed === true ? <Status label={t("orders.guaranteed")} tone="blue" /> : null}
                    {order.invoiceIssued === true ? <Status label={t("orders.invoiced")} tone="green" /> : null}
                  </View>
                  <T kind="caption" tone="muted">{t("orders.tapDetail")}</T>
                </Pressable>
              </MotionEnter>
            );
          })}
        </View>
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
      <Status label={detail.status} tone="blue" />
      <ProcurementStageRail stage={stage} />
      <Pan>
        <CheckpointRail checkpoints={detail.checkpoints} orderStatus={detail.status} />
      </Pan>
      <Pan style={{ gap: 8 }}>
        <T kind="caption" tone="muted">{t("tracking.paymentProof")}</T>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Ionicons name={detail.paymentGuaranteed ? "shield-checkmark-outline" : "time-outline"} size={18} color={detail.paymentGuaranteed ? colors.blue : colors.muted} />
          <T kind="label">{detail.paymentGuaranteed ? t("orders.guaranteed") : t("tracking.paymentPending")}</T>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Ionicons name={detail.invoiceIssued ? "document-text-outline" : "document-outline"} size={18} color={detail.invoiceIssued ? colors.blue : colors.muted} />
          <T kind="label">{detail.invoiceIssued ? t("orders.invoiced") : t("tracking.invoicePending")}</T>
        </View>
        <T kind="caption" tone="muted">{t("tracking.grnNote")}</T>
      </Pan>
      {(detail.items?.length ?? 0) > 0 ? (
        <Pan style={{ gap: space.sm }}>
          <T kind="caption" tone="muted">{t("orders.items")}</T>
          <Group>
            {(detail.items ?? []).map((item, index) => (
              <Row
                key={item.id}
                title={item.product.name}
                detail={`${item.receivedQuantity}/${item.quantity} ${item.product.unitOfMeasure || ""}`.trim()}
                hairline={index < (detail.items?.length ?? 0) - 1}
              />
            ))}
          </Group>
        </Pan>
      ) : null}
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

export function DeskSurface({ deskPath, onOpen, onSignOut, testID = "screen-desk" }: { deskPath: string; onOpen: () => void; onSignOut?: () => void; testID?: string }) {
  const { t } = useLocale();
  return (
    <Page testID={testID}>
      <T kind="title">{t("workspace.desk.title")}</T>
      <T kind="body" tone="muted">{t("workspace.desk.summary")}</T>
      <Notice>{deskPath}</Notice>
      <Button label={t("action.openDesk")} onPress={onOpen} />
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
  onRetry,
  note,
  testID = "screen-receive",
}: {
  orderNumber: string;
  lines: Array<{ id: string; name: string; remaining: number; received: string; accepted: string; reason: string; notes: string }>;
  onChange: (id: string, field: "received" | "accepted" | "reason" | "notes", value: string) => void;
  photoReady: boolean;
  onPhoto: () => void;
  onSubmit: () => void;
  onRetry?: () => void;
  note?: string;
  testID?: string;
}) {
  const { t } = useLocale();
  return (
    <Page testID={testID}>
      <T kind="caption" tone="muted">{t("receive.title")}</T>
      <T kind="title">{orderNumber}</T>
      <ReceivingStageRail />
      <Notice>{t("receive.paymentRule")}</Notice>
      {lines.map((line, index) => (
        <MotionEnter key={line.id} index={index}>
          <View style={{ gap: space.sm }}>
            <T kind="headline">{line.name}</T>
            <T kind="body" tone="muted">{`${t("fact.remaining")} ${line.remaining}`}</T>
            <Field label={t("receive.received")} value={line.received} onChangeText={(value) => onChange(line.id, "received", value)} keyboardType="number-pad" />
            <Field label={t("receive.accepted")} value={line.accepted} onChangeText={(value) => onChange(line.id, "accepted", value)} keyboardType="number-pad" />
            <Field label={t("receive.reason")} value={line.reason} onChangeText={(value) => onChange(line.id, "reason", value)} />
            <Field label={t("receive.notes")} value={line.notes} onChangeText={(value) => onChange(line.id, "notes", value)} />
          </View>
        </MotionEnter>
      ))}
      <Button label={photoReady ? t("receive.photoHeld") : t("receive.photo")} tone={photoReady ? "quiet" : "chrome"} onPress={onPhoto} testID="receipt-photo" />
      {note ? <Notice tone={note === t("receive.saved") || note === t("receive.queued") ? "paper" : "danger"}>{note}</Notice> : null}
      {onRetry ? <Button label={t("action.retry")} tone="quiet" onPress={onRetry} testID="receipt-retry" /> : null}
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
          <View key={key} style={{ flex: 1, height: 3, borderRadius: 0, backgroundColor: index === receivingStages.length - 1 ? colors.blue : colors.lineSoft }} />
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
        <View style={{ width: 46, height: 46, borderRadius: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.iceWash, borderWidth: 1, borderColor: colors.frame }}>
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
          <View style={{ width: 56, height: 56, borderRadius: 0, alignItems: "center", justifyContent: "center", backgroundColor: colors.iceWash, borderWidth: 1, borderColor: colors.frame }}>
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
