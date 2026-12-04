/**
 * Preview dev sign-in is an operator-only review path. It is on only when the
 * build flag is exactly "1", is never combined with the no-auth gallery, and
 * is refused in environments that are not known mobile distribution channels.
 */
export type DevSignInGateInput = {
  flag: string | undefined;
  visualReview?: boolean;
  executionEnvironment?: string | null;
};

const KNOWN_MOBILE_ENVIRONMENTS = ["standalone", "storeClient", "bare"];

export function devSignInEnabled({
  flag,
  visualReview = false,
  executionEnvironment,
}: DevSignInGateInput): boolean {
  if (flag !== "1") return false;
  if (visualReview) return false;
  if (executionEnvironment === undefined || executionEnvironment === null) return true;
  return KNOWN_MOBILE_ENVIRONMENTS.includes(executionEnvironment);
}
