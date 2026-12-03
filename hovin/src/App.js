import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  AppState,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView, SafeAreaProvider } from "react-native-safe-area-context";
import { ClerkProvider, useAuth } from "@clerk/expo";
import { useSignIn } from "@clerk/expo/legacy";
import { tokenCache } from "@clerk/expo/token-cache";
import * as Secure from "expo-secure-store";
import { randomUUID } from "expo-crypto";
import { CameraPanel } from "./CameraPanel";
import { client, openField } from "./session";
import { approve, quantity, receipt } from "./field.mjs";

const cream = "#F7F3EB",
  ink = "#292722",
  purple = "#795096",
  line = "#D5CCBD";
const serif = Platform.select({ ios: "Georgia", android: "serif" });
function Button({ label, action, quiet = false, disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={action}
      style={({ pressed }) => ({
        minHeight: 48,
        justifyContent: "center",
        paddingHorizontal: 16,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: quiet ? line : ink,
        backgroundColor: quiet ? cream : ink,
        opacity: disabled ? 0.45 : pressed ? 0.72 : 1,
      })}
    >
      <Text style={{ textAlign: "center", color: quiet ? ink : cream, fontWeight: "600" }}>
        {label}
      </Text>
    </Pressable>
  );
}
function Input({ label, value, set, numeric = false }) {
  return (
    <View style={{ gap: 5 }}>
      <Text style={{ color: ink }}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={set}
        keyboardType={numeric ? "number-pad" : "default"}
        autoCapitalize="none"
        selectionColor={purple}
        style={{
          color: ink,
          minHeight: 48,
          paddingHorizontal: 12,
          borderColor: line,
          borderWidth: 1,
          borderRadius: 8,
        }}
      />
    </View>
  );
}
function Login({ t }) {
  const { signIn, setActive } = useSignIn();
  const [email, E] = useState(""),
    [code, C] = useState(""),
    [sent, S] = useState(false),
    [err, F] = useState(""),
    [busy, B] = useState(false);
  async function enter() {
    B(true);
    F("");
    try {
      if (!sent) {
        const attempt = await signIn.create({ identifier: email.trim() });
        const factor = attempt.supportedFirstFactors?.find((f) => f.strategy === "email_code");
        if (!factor) throw Error();
        await signIn.prepareFirstFactor({
          strategy: "email_code",
          emailAddressId: factor.emailAddressId,
        });
        S(true);
      } else {
        const result = await signIn.attemptFirstFactor({ strategy: "email_code", code });
        if (result.status !== "complete") throw Error();
        await setActive({ session: result.createdSessionId });
      }
    } catch {
      F(t("Sign-in could not be completed.", "تعذر تسجيل الدخول."));
    } finally {
      B(false);
    }
  }
  return (
    <>
      <Title>{t("Staff sign-in", "دخول الموظفين")}</Title>
      <Input
        label={sent ? t("Verification code", "رمز التحقق") : t("Work email", "البريد المهني")}
        value={sent ? code : email}
        set={sent ? C : E}
        numeric={sent}
      />
      <Button
        label={sent ? t("Sign in", "تسجيل الدخول") : t("Send code", "إرسال الرمز")}
        disabled={busy || !signIn}
        action={enter}
      />
      <Text>{err}</Text>
    </>
  );
}
function Title({ children }) {
  return (
    <Text accessibilityRole="header" style={{ fontFamily: serif, fontSize: 34, color: ink }}>
      {children}
    </Text>
  );
}
function Panel({ children, dark = false }) {
  return (
    <View
      style={{
        gap: 10,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: dark ? ink : line,
        backgroundColor: dark ? ink : "#FFFDF8",
      }}
    >
      {children}
    </View>
  );
}
function Desk({ t, ar, userId, getToken, signOut }) {
  const [field, F] = useState(null),
    [tasks, T] = useState([]),
    [deliveries, D] = useState([]),
    [history, H] = useState([]),
    [screen, S] = useState("desk");
  const [order, O] = useState(null),
    [entries, E] = useState({}),
    [product, P] = useState(null),
    [barcode, B] = useState(""),
    [number, N] = useState("");
  const [camera, C] = useState(null),
    [notice, M] = useState(""),
    [busy, L] = useState(false),
    [syncState, X] = useState("starting"),
    [lastSync, Y] = useState(null);
  const [catalog, K] = useState([]),
    [quotes, Q] = useState([]),
    [chosen, J] = useState(null),
    [requestQty, R] = useState("");
  const lock = useRef(false),
    service = useRef(null),
    auth = useRef(getToken),
    generation = useRef(0),
    fade = useRef(new Animated.Value(1)).current;
  auth.current = getToken;
  const say = (en, ar) => {
    const msg = t(en, ar);
    M(msg);
    AccessibilityInfo.announceForAccessibility(msg);
  };
  async function run(fn) {
    if (lock.current) return;
    lock.current = true;
    L(true);
    try {
      await fn();
    } catch (e) {
      say(
        e.message === "quantity"
          ? "Check the quantities."
          : "Action incomplete. Check connection and current permissions.",
        e.message === "quantity"
          ? "راجع الكميات."
          : "لم تكتمل العملية. تحقق من الاتصال والصلاحيات.",
      );
    } finally {
      lock.current = false;
      L(false);
    }
  }
  useEffect(() => {
    let alive = true;
    let timer, listener;
    const epoch = ++generation.current;
    async function init() {
      const api = client(() => auth.current());
      const binding = "hovin.scope." + userId;
      let context;
      try {
        context = (await api("/mobile/context")).user;
        if (context.platformRole !== "HOTEL" || !context.hotelId)
          throw Object.assign(Error("scope"), { status: 403 });
        await Secure.setItemAsync(
          binding,
          JSON.stringify({ context, until: Date.now() + 8 * 3600000 }),
        );
      } catch (e) {
        if (e.status) {
          await Secure.deleteItemAsync(binding);
          throw e;
        }
        const lease = JSON.parse((await Secure.getItemAsync(binding)) || "null");
        if (!lease || lease.until < Date.now()) throw e;
        context = lease.context;
      }
      const f = await openField(
        [
          userId,
          context.tenantId,
          context.hotelId,
          context.departmentId,
          [...context.permissions].sort(),
        ],
        api,
      );
      async function refresh() {
        X("syncing");
        const now = (await api("/mobile/context")).user;
        if (
          now.id !== context.id ||
          now.tenantId !== context.tenantId ||
          now.hotelId !== context.hotelId ||
          now.departmentId !== context.departmentId ||
          now.platformRole !== "HOTEL" ||
          now.role !== context.role ||
          JSON.stringify([...now.permissions].sort()) !==
            JSON.stringify([...context.permissions].sort())
        )
          throw Object.assign(Error("scope"), { status: 403 });
        if (!alive) return;
        await f.queue.sync();
        const [orders, receipts] = await Promise.all([
          now.permissions.includes("order:approve") ? api("/orders") : { orders: [] },
          api("/mobile/receipts").catch((e) => {
            if (e.status === 403) return { handoffs: [] };
            throw e;
          }),
        ]);
        if (!alive) return;
        const approvals = orders.orders
          .filter((o) => o.allowedActions?.includes("APPROVED"))
          .map(({ id, orderNumber, total, currency }) => ({ id, orderNumber, total, currency }));
        T(approvals);
        await f.save("approvals", approvals);
        await f.save("deliveries", receipts.handoffs);
        D(receipts.handoffs);
        H(await f.queue.list());
        const syncedAt = new Date().toISOString();
        await f.save("last-sync", syncedAt);
        Y(syncedAt);
        X("current");
      }
      async function tick() {
        if (!alive || lock.current) return;
        await run(async () => {
          try {
            await refresh();
          } catch (e) {
            if ([401, 403].includes(e.status)) {
              await Secure.deleteItemAsync(binding);
              F(null);
              T([]);
              D([]);
              O(null);
              H([]);
              K([]);
              Q([]);
              P(null);
              S("desk");
              service.current = null;
              alive = false;
            }
            if (!e.status) {
              X("offline");
              H(await f.queue.list());
              return;
            }
            throw e;
          }
        });
      }
      if (!alive || epoch !== generation.current) return;
      service.current = { api, refresh };
      F(f);
      T((await f.read("approvals")) || []);
      D((await f.read("deliveries")) || []);
      Y(await f.read("last-sync"));
      H(await f.queue.list());
      await tick();
      if (!alive) return;
      timer = setInterval(() => {
        if (AppState.currentState === "active") tick();
      }, 30000);
      listener = AppState.addEventListener("change", (state) => {
        if (state === "active") tick();
      });
    }
    init().catch(() => {
      if (alive)
        say(
          "Workspace unavailable. Check your test server and sign in again.",
          "مساحة العمل غير متاحة. تحقق من الخادم وأعد تسجيل الدخول.",
        );
    });
    return () => {
      alive = false;
      clearInterval(timer);
      listener?.remove();
    };
  }, [userId]);
  function navigate(s) {
    S(s);
    C(null);
    M("");
    AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!reduced) {
        fade.setValue(0.65);
        Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: true }).start();
      }
    });
  }
  async function cached(path, key) {
    try {
      const value = await service.current.api(path);
      await field.save(key, value);
      return value;
    } catch (e) {
      if (e.status) throw e;
      const value = await field.read(key);
      if (!value) throw e;
      return value;
    }
  }
  async function scan(raw) {
    C(null);
    const code = raw.trim();
    B(code);
    P(null);
    const target = screen === "receive" ? "/hovin/sense" : "/inventory/counts";
    const match = await cached(
      target + "?barcode=" + encodeURIComponent(code),
      target + ":" + code,
    );
    if (screen === "receive") {
      const matches = order.items.filter((i) => i.product.id === match.product.id);
      if (matches.length !== 1) throw Error("product");
      say("Matched line: " + matches[0].product.name, "الصنف المطابق: " + matches[0].product.name);
    } else {
      P(match.product);
      N("");
    }
  }
  async function save(kind) {
    const id = randomUUID(),
      payload =
        kind === "receipt"
          ? receipt(order, entries)
          : {
              clientSubmissionId: id,
              productId: product.id,
              observedQuantity: quantity(number),
              barcode,
              capturedAt: new Date().toISOString(),
            };
    await field.queue.add(kind, id, payload);
    O(null);
    P(null);
    B("");
    N("");
    navigate("activity");
    H(await field.queue.list());
    say("Saved on this device.", "تم الحفظ على هذا الجهاز.");
    try {
      await service.current.refresh();
    } catch (e) {
      if (e.status) throw e;
    }
  }
  async function repeatExpiredCount(row) {
    const prior = JSON.parse(row.payload);
    navigate("count");
    B(prior.barcode || "");
    N("");
    P(null);
    if (prior.barcode) {
      await scan(prior.barcode);
      return;
    }
    P({
      id: prior.productId,
      name: t("Previously counted product", "الصنف الذي تم جرده سابقاً"),
      unitOfMeasure: "",
    });
  }
  const nav = (s, en, ar) => (
    <Button quiet label={t(en, ar)} disabled={busy} action={() => navigate(s)} />
  );
  return (
    <>
      <View
        accessibilityRole={syncState === "offline" ? "alert" : "text"}
        style={{
          padding: 12,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: syncState === "offline" ? purple : line,
          backgroundColor: syncState === "offline" ? "#EFE5F4" : cream,
        }}
      >
        <Text style={{ color: ink, fontWeight: "600" }}>
          {syncState === "offline"
            ? t("Offline · showing saved work", "غير متصل · يتم عرض العمل المحفوظ")
            : syncState === "syncing" || syncState === "starting"
              ? t("Syncing…", "جارٍ المزامنة…")
              : t("Server current", "البيانات محدّثة")}
        </Text>
        {lastSync && (
          <Text style={{ color: ink, opacity: 0.72 }}>
            {t("Last sync", "آخر مزامنة")} ·{" "}
            {new Date(lastSync).toLocaleString(ar ? "ar-EG" : "en-EG")}
          </Text>
        )}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {nav("desk", "Tasks", "المهام")}
        {nav("count", "Stock count", "الجرد")}
        {nav("activity", "Activity", "السجل")}
        <Button
          quiet
          label={t("Catalogue", "الدليل")}
          disabled={!field || busy}
          action={() =>
            run(async () => {
              Q([]);
              J(null);
              navigate("catalog");
              const result = await cached("/catalog", "catalog");
              K(result.products);
            })
          }
        />
      </View>
      <Animated.View style={{ opacity: fade, gap: 14 }}>
        {screen === "catalog" && field && (
          <>
            <Title>{t("Procurement", "المشتريات")}</Title>
            <Button
              quiet
              label={t("Review quotes", "مراجعة عروض الأسعار")}
              disabled={busy}
              action={() => run(async () => Q((await service.current.api("/quotes")).quotes))}
            />
            {quotes
              .filter((q) => ["PENDING", "QUOTED"].includes(q.rfq.status))
              .map((q) => (
                <View key={q.id} style={{ gap: 8 }}>
                  <Text>
                    {q.rfq.product?.name} · {q.reference} · {q.quantity} × {q.unitPrice}{" "}
                    {q.currency}
                  </Text>
                  <Text>
                    {t("Total", "الإجمالي")} · {q.cost?.totalCost} {q.currency}
                  </Text>
                  <Button
                    label={t("Place order for approval", "إرسال الطلب للاعتماد")}
                    disabled={busy}
                    action={() =>
                      run(async () => {
                        const result = await service.current.api("/quotes/accept", "POST", {
                          quoteId: q.id,
                        });
                        if (!result.order?.id) throw Error("response");
                        Q(quotes.filter((v) => v.rfq.id !== q.rfq.id));
                        say(
                          "Order recorded: " + result.order.orderNumber,
                          "تم تسجيل الطلب: " + result.order.orderNumber,
                        );
                      })
                    }
                  />
                </View>
              ))}
            {chosen ? (
              <>
                <Text>
                  {chosen.name} · {chosen.unitOfMeasure}
                </Text>
                <Input
                  numeric
                  label={t("Requested quantity", "الكمية المطلوبة")}
                  value={requestQty}
                  set={R}
                />
                <Button
                  disabled={busy}
                  label={t("Request quotation", "طلب عرض سعر")}
                  action={() =>
                    run(async () => {
                      const qty = quantity(requestQty);
                      if (!qty) throw Error("quantity");
                      await field.queue.add("request", randomUUID(), {
                        productId: chosen.id,
                        quantity: qty,
                      });
                      J(null);
                      navigate("activity");
                      H(await field.queue.list());
                      await service.current.refresh();
                    })
                  }
                />
              </>
            ) : (
              catalog.map((p) => (
                <Button
                  quiet
                  key={p.id}
                  label={p.name + " · " + p.unitOfMeasure}
                  action={() => {
                    J(p);
                    R("");
                  }}
                />
              ))
            )}
          </>
        )}
        {screen === "desk" && (
          <>
            <Title>{t("Hotel operations", "عمليات الفندق")}</Title>
            <Panel dark>
              <View
                accessibilityRole="summary"
                style={{
                  borderInlineStartWidth: 3,
                  borderInlineStartColor: purple,
                  paddingStart: 12,
                }}
              >
                <Text style={{ color: cream, fontFamily: serif, fontSize: 26 }}>
                  {t("Field work, clearly queued", "العمل الميداني، بترتيب واضح")}
                </Text>
                <Text style={{ color: cream, opacity: 0.78, lineHeight: 22 }}>
                  {tasks.length} {t("awaiting sign-off", "بانتظار الاعتماد")} · {deliveries.length}{" "}
                  {t("incoming deliveries", "توريدات واردة")}
                </Text>
              </View>
            </Panel>
            <Text style={{ fontSize: 20, fontFamily: serif }}>
              {t("Awaiting sign-off", "بانتظار الاعتماد")}
            </Text>
            {tasks.map((o) => (
              <Panel key={o.id}>
                <Text>
                  {o.orderNumber} · {o.total ?? "—"} {o.currency}
                </Text>
                <Button
                  disabled={busy || syncState === "offline"}
                  label={t("Approve", "اعتماد")}
                  action={() =>
                    run(async () => {
                      const state = await approve(service.current.api, o.id);
                      T(tasks.filter((v) => v.id !== o.id));
                      say(
                        state === "approved"
                          ? "Approved"
                          : "Signature recorded. Another signature is required.",
                        state === "approved" ? "تم الاعتماد" : "تم تسجيل الاعتماد. يلزم توقيع آخر.",
                      );
                    })
                  }
                />
              </Panel>
            ))}
            {!tasks.length && <Text>{t("No approvals loaded.", "لا توجد اعتمادات محمّلة.")}</Text>}
            <Text style={{ fontSize: 20, fontFamily: serif }}>
              {t("Incoming deliveries", "التوريدات الواردة")}
            </Text>
            {deliveries.map((d) => (
              <Button
                quiet
                key={d.orderId}
                disabled={busy || !field}
                label={d.orderNumber + " · " + d.remainingQuantity}
                action={() =>
                  run(async () => {
                    const { order: po } = await cached(
                      "/mobile/receipts/" + encodeURIComponent(d.orderId),
                      "receipt:" + d.orderId,
                    );
                    O(po);
                    E({});
                    B("");
                    navigate("receive");
                  })
                }
              />
            ))}
          </>
        )}
        {screen === "receive" && order && (
          <>
            <Title>{order.orderNumber}</Title>
            {order.items.map((i) => {
              const entry = entries[i.id] ?? {};
              const update = (key, value) =>
                E((previous) => ({ ...previous, [i.id]: { ...previous[i.id], [key]: value } }));
              return (
                <View
                  key={i.id}
                  style={{ gap: 10, borderTopWidth: 1, borderColor: line, paddingTop: 12 }}
                >
                  <Text style={{ fontFamily: serif, fontSize: 22 }}>
                    {i.product.name} · {i.remainingQuantity} {i.product.unitOfMeasure}
                  </Text>
                  <Input
                    numeric
                    label={t("Units received", "الوحدات المستلمة")}
                    value={entry.received ?? ""}
                    set={(v) => update("received", v)}
                  />
                  <Input
                    numeric
                    label={t("Rejected units", "الوحدات المرفوضة")}
                    value={entry.rejected ?? ""}
                    set={(v) => update("rejected", v)}
                  />
                  {!!entry.rejected && (
                    <Input
                      label={t("Reason for rejection", "سبب الرفض")}
                      value={entry.reason ?? ""}
                      set={(v) => update("reason", v)}
                    />
                  )}
                  <Input
                    label={t("Shortage or condition note", "ملاحظة العجز أو الحالة")}
                    value={entry.note ?? ""}
                    set={(v) => update("note", v)}
                  />
                </View>
              );
            })}
          </>
        )}
        {screen === "count" && <Title>{t("Stock count", "جرد المخزون")}</Title>}
        {field && ["count", "receive"].includes(screen) && (
          <>
            <Input
              label={t("Barcode", "الباركود")}
              value={barcode}
              set={(v) => {
                B(v);
                P(null);
              }}
            />
            <Button
              quiet
              label={t("Look up code", "بحث بالرمز")}
              disabled={busy || !barcode}
              action={() => run(() => scan(barcode))}
            />
            <Button
              label={t("Scan barcode", "مسح الباركود")}
              disabled={busy}
              action={() => C("scan")}
            />
            {camera && (
              <CameraPanel
                key={camera}
                mode={camera}
                Button={Button}
                t={t}
                close={() => C(null)}
                onScan={(v) => run(() => scan(v))}
                onSuggest={(v) => {
                  N(String(v));
                  C(null);
                }}
              />
            )}
            {screen === "count" && product && (
              <>
                <Text>
                  {product.name} · {product.unitOfMeasure}
                </Text>
                <Button
                  quiet
                  label={t("Count matching packs by photo", "عد العبوات المتشابهة بالصورة")}
                  action={() => C("photo")}
                />
                <Input
                  numeric
                  label={t("Confirmed quantity", "الكمية المؤكدة")}
                  value={number}
                  set={N}
                />
                <Button
                  disabled={busy || number === ""}
                  label={t("Confirm observation", "تأكيد نتيجة الجرد")}
                  action={() => run(() => save("count"))}
                />
              </>
            )}
            {screen === "receive" && order && (
              <Button
                disabled={busy || !order.canRecordReceipt}
                label={t("Record quantities received", "تسجيل الكميات المستلمة")}
                action={() => run(() => save("receipt"))}
              />
            )}
          </>
        )}
        {screen === "activity" && (
          <>
            <Title>{t("Activity", "سجل العمليات")}</Title>
            {history.map((row) => (
              <View
                key={row.id}
                style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: line }}
              >
                <Text>
                  {row.kind === "receipt"
                    ? t("Receipt", "استلام")
                    : row.kind === "request"
                      ? t("Quotation request", "طلب عرض سعر")
                      : t("Stock observation", "نتيجة جرد")}{" "}
                  ·{" "}
                  {
                    {
                      sent: t("Recorded", "مسجل"),
                      review: t("Needs review", "يتطلب مراجعة"),
                      queued: t("On device", "على الجهاز"),
                    }[row.state]
                  }
                </Text>
                {row.detail === "COUNT_CAPTURE_EXPIRED" ? (
                  <View style={{ gap: 8 }}>
                    <Text accessibilityRole="alert">
                      {t(
                        "This count is more than 24 hours old. Capture a fresh count before sending it.",
                        "مرّ أكثر من 24 ساعة على هذا الجرد. التقط جرداً جديداً قبل الإرسال.",
                      )}
                    </Text>
                    <Button
                      quiet
                      label={t("Capture a fresh count", "التقاط جرد جديد")}
                      disabled={busy}
                      action={() => run(() => repeatExpiredCount(row))}
                    />
                  </View>
                ) : (
                  <Text selectable>{row.detail || row.id}</Text>
                )}
              </View>
            ))}
            <Button
              label={t("Sync now", "مزامنة الآن")}
              disabled={!field || busy}
              action={() => run(() => service.current.refresh())}
            />
          </>
        )}
      </Animated.View>
      {!!notice && <Text accessibilityLiveRegion="polite">{notice}</Text>}
      <Button
        quiet
        label={t("Sign out", "تسجيل الخروج")}
        disabled={busy}
        action={() => run(() => signOut())}
      />
    </>
  );
}
function Session({ t, ar }) {
  const auth = useAuth();
  return !auth.isLoaded ? (
    <Text>{t("Loading…", "جار التحميل…")}</Text>
  ) : auth.isSignedIn ? (
    <Desk key={auth.userId} t={t} ar={ar} {...auth} />
  ) : (
    <Login t={t} />
  );
}
export default function App() {
  const [ar, A] = useState(Intl.DateTimeFormat().resolvedOptions().locale.startsWith("ar"));
  const t = (en, arabic) => (ar ? arabic : en);
  const key = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: cream }}>
        <StatusBar barStyle="dark-content" />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ direction: ar ? "rtl" : "ltr", padding: 22, gap: 18 }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottomWidth: 1,
              borderColor: line,
              paddingBottom: 16,
            }}
          >
            <Image
              accessible
              accessibilityLabel="HOVIN"
              source={require("../assets/wordmark.png")}
              resizeMode="contain"
              style={{ width: 124, height: 48 }}
            />
            <Button quiet label={ar ? "English" : "العربية"} action={() => A(!ar)} />
          </View>
          {key?.startsWith("pk_test_") ? (
            <ClerkProvider publishableKey={key} tokenCache={tokenCache}>
              <Session t={t} ar={ar} />
            </ClerkProvider>
          ) : (
            <Title>{t("Configure test sign-in", "إعداد تسجيل الدخول التجريبي")}</Title>
          )}
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
