import { useCallback, useEffect, useState } from "react";
import { Linking, ScrollView, View } from "react-native";
import { Button, Field, Notice, T } from "../../src/components/ui";
import { Page } from "../../src/screens/surfaces";
import { usePhoneContext } from "../../src/session/usePhone";
import { HovinApiError } from "../../src/api/hovin";

type Check = { id: string; route: string; verdict: string; status: string; statusLabel: string; handedOffAt: string | null; memberConfirmedAt: string | null; resultStatus: string | null; resultNote: string | null; evidenceClass: string; updatedAt: string };

/** Persistent funding-referral task.
 * One task, resumable: copy the referral code, continue on the funder's app,
 * or report that the code could not be applied. The funder's identity is only
 * revealed after handoff, and application outcomes are never shown as HV decisions. */
export default function FundingTask() {
  const phone = usePhoneContext();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [reference, setReference] = useState("");
  const [task, setTask] = useState<Check | null>(null);
  const [credential, setCredential] = useState<{ verifiedOnboardings: number; required: number; nextAction: string } | null>(null);
  const [handoff, setHandoff] = useState<{ name: string; destination: string; storeUrl: string | null; referralCode: string | null } | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const body = await phone.client().fundingTask();
      setTask(body.checks[0] ?? null);
      setCredential(body.credential);
    } catch (cause) {
      setError(cause instanceof HovinApiError ? cause.code : "FUNDING_TASK_UNAVAILABLE");
    } finally { setLoading(false); }
  }, [phone]);

  useEffect(() => { void load(); }, [load]);

  const act = async (next: "consent" | "proceed" | "couldNotApply" | "confirmed") => {
    if (!task || busy) return;
    setBusy(true); setError(""); setNote("");
    try {
      if (next === "consent") {
        const body = await phone.client().fundingConsent(task.id);
        setTask({ ...task, status: body.status, statusLabel: body.statusLabel }); setNote(body.statusLabel);
      } else if (next === "proceed") {
        const body = await phone.client().fundingHandoff(task.id);
        setTask({ ...task, status: body.status, statusLabel: body.statusLabel });
        setHandoff({ name: body.handoff.name, destination: body.handoff.destination, storeUrl: body.handoff.playStoreUrl ?? body.handoff.appStoreUrl ?? null, referralCode: body.handoff.referralCode ?? null });
        setNote(body.notice);
      } else if (next === "couldNotApply") {
        setNote("Noted. HV will follow up with the funding partner on this code failure.");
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
            <T kind="body" tone="muted">No funding task yet. This account has not started a funding readiness check.</T>
            <Button label="Open the funding desk" tone="quiet" onPress={() => void Linking.openURL("https://hotelsvendors.com/funding")} testID="funding-task-open-desk" />
          </View>
        ) : (
          <View style={{ paddingTop: 12 }}>
            <T kind="body">{`Status: ${task.statusLabel}`}</T>
            {task.status === "CHECKLIST_STARTED" ? (
              <T kind="body" tone="muted">Complete the readiness checklist on the web desk first, then return here to continue.</T>
            ) : null}
            {task.status === "CONSENTED" ? (
              <Button label="Get the referral code" tone="blue" disabled={busy} onPress={() => void act("proceed")} testID="funding-task-handoff" />
            ) : null}
            {(task.status === "HANDED_OFF" || task.status === "MEMBER_CONFIRMED_APP") ? (
              <View style={{ paddingTop: 8 }}>
                <T kind="caption">Continue in the funding partner's mobile app and complete their KYC there.</T>
                {handoff?.referralCode ? <T kind="caption">{`Enter this code in ${handoff.name}: ${handoff.referralCode}`}</T> : <T kind="caption">You will be asked to enter the referral code in the funder's app.</T>}
                {handoff ? <Button label={`Open ${handoff.name}`} tone="blue" onPress={() => void Linking.openURL(handoff.destination)} testID="funding-task-open-funder" /> : null}
                <T kind="caption" tone="muted">If you could not apply the code, report it below so HV can follow up with the funder.</T>
                <Field label="Report the problem (optional)" value={note} onChangeText={setNote} multiline testID="funding-task-problem" />
                <Button label="I could not apply the code" tone="quiet" disabled={busy} onPress={() => void act("couldNotApply")} testID="funding-task-could-not-apply" />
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
