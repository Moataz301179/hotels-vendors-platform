import { useCallback, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { Linking, ScrollView, View } from "react-native";
import { Button, Field, Notice, T } from "../../src/components/ui";
import { Page } from "../../src/screens/surfaces";
import { usePhoneContext } from "../../src/session/usePhone";
import { HovinApiError } from "../../src/api/hovin";

type Check = { id: string; route: string; verdict: string; status: string; statusLabel: string; handedOffAt: string | null; memberConfirmedAt: string | null; resultStatus: string | null; resultNote: string | null; updatedAt: string };
type StoredTask = { taskId: string; handoff?: { name: string; destination: string } };
const TASK_KEY = "hovin-funding-task";

/** Persistent funding-referral task. The readiness API remains the source of truth. */
export default function FundingTask() {
  const phone = usePhoneContext();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [reference, setReference] = useState("");
  const [task, setTask] = useState<Check | null>(null);
  const [credential, setCredential] = useState<{ verifiedOnboardings: number; required: number; nextAction: string } | null>(null);
  const [handoff, setHandoff] = useState<{ name: string; destination: string } | null>(null);

  const persist = useCallback(async (value: StoredTask) => {
    await SecureStore.setItemAsync(TASK_KEY, JSON.stringify(value)).catch(() => undefined);
  }, []);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [body, storedRaw] = await Promise.all([
        phone.client().fundingTask(),
        SecureStore.getItemAsync(TASK_KEY).catch(() => null),
      ]);
      const stored = storedRaw ? JSON.parse(storedRaw) as StoredTask : null;
      const selected = body.checks.find((check) => check.id === stored?.taskId) ?? body.checks[0] ?? null;
      setTask(selected);
      setCredential(body.credential);
      if (selected) {
        await persist({ taskId: selected.id, ...(stored?.handoff ? { handoff: stored.handoff } : {}) });
        if (stored?.handoff) setHandoff(stored.handoff);
      }
    } catch (cause) {
      setError(cause instanceof HovinApiError ? cause.code : "FUNDING_TASK_UNAVAILABLE");
    } finally { setLoading(false); }
  }, [phone.client]);

  useEffect(() => { void load(); }, [load]);

  const act = async (next: "proceed" | "confirmed") => {
    if (!task || busy) return;
    setBusy(true); setError("");
    try {
      if (next === "proceed") {
        const body = await phone.client().fundingHandoff(task.id);
        setTask({ ...task, status: body.status, statusLabel: body.statusLabel });
        const nextHandoff = { name: body.handoff.name, destination: body.handoff.destination };
        setHandoff(nextHandoff);
        await persist({ taskId: task.id, handoff: nextHandoff });
        setNote(body.notice);
      } else {
        const body = await phone.client().fundingMemberConfirmed(task.id, reference || undefined);
        setTask({ ...task, status: body.status, statusLabel: body.statusLabel, memberConfirmedAt: new Date().toISOString() });
        setNote(body.statusLabel);
      }
    } catch (cause) {
      setError(cause instanceof HovinApiError ? cause.code : "FUNDING_TASK_FAILED");
    } finally { setBusy(false); }
  };

  if (loading) return <Page testID="screen-funding-task"><T kind="body">Loading task…</T></Page>;

  return (
    <Page testID="screen-funding-task">
      <ScrollView>
        <T kind="title">Finish funding onboarding</T>
        {credential ? <T kind="caption">{`${credential.nextAction} (${credential.verifiedOnboardings}/${credential.required} verified onboardings)`}</T> : null}
        {error ? <Notice tone="danger">{error}</Notice> : null}
        {note ? <Notice>{note}</Notice> : null}
        {!task ? (
          <View style={{ paddingTop: 12 }}>
            <T kind="body" tone="muted">No funding task yet. Complete the readiness checklist on the funding desk first.</T>
            <Button label="Open the funding desk" tone="quiet" onPress={() => void Linking.openURL("https://hotelsvendors.com/funding")} testID="funding-task-open-desk" />
          </View>
        ) : (
          <View style={{ paddingTop: 12 }}>
            <T kind="body">{`Status: ${task.statusLabel}`}</T>
            {task.status === "CHECKLIST_STARTED" ? <Button label="Open the funding desk" tone="quiet" onPress={() => void Linking.openURL("https://hotelsvendors.com/funding")} testID="funding-task-checklist-desk" /> : null}
            {task.status === "CONSENTED" ? <Button label="Continue with the funding partner" tone="blue" disabled={busy} onPress={() => void act("proceed")} testID="funding-task-handoff" /> : null}
            {(task.status === "HANDED_OFF" || task.status === "MEMBER_CONFIRMED_APP") ? (
              <View style={{ paddingTop: 8 }}>
                <T kind="caption">Continue in the funding partner's mobile app and complete their checks there.</T>
                {handoff ? <Button label={`Open ${handoff.name}`} tone="blue" onPress={() => void Linking.openURL(handoff.destination)} testID="funding-task-open-funder" /> : <Button label="Open the funding desk" tone="quiet" onPress={() => void Linking.openURL("https://hotelsvendors.com/funding")} testID="funding-task-recover-desk" />}
                <Field label="Your application reference from the partner app (optional)" value={reference} onChangeText={setReference} testID="funding-task-reference" />
                <Button label="I completed onboarding there" tone="blue" disabled={busy} onPress={() => void act("confirmed")} testID="funding-task-confirmed" />
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>
    </Page>
  );
}
