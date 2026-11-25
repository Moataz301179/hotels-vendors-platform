/** A response window counts as closed only when the deadline is a valid date that has passed. Missing or invalid means not closed (the server stays the authority). */
export function responseWindowClosed(deadline: string | Date | null | undefined, now: number = Date.now()): boolean {
  if (!deadline) return false;
  const at = new Date(deadline).getTime();
  return Number.isFinite(at) && at <= now;
}
