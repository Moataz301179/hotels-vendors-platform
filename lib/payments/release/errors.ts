export class DuplicateKeyError extends Error {
  constructor(public readonly idempotencyKey: string) {
    super(`release already recorded for idempotency key ${idempotencyKey}`);
    this.name = "DuplicateKeyError";
  }
}

export class StaleTransitionError extends Error {
  constructor(
    public readonly releaseId: string,
    public readonly expectedVersion: number,
    public readonly expected: string[]
  ) {
    super(`release ${releaseId} is not in ${expected.join("|")} at version ${expectedVersion}`);
    this.name = "StaleTransitionError";
  }
}

/** The funder may or may not have acted. Never retried blindly: resume queries first. */
export class FunderUncertainError extends Error {
  constructor(message: string, public readonly httpStatus?: number) {
    super(message);
    this.name = "FunderUncertainError";
  }
}

/** The funder definitively refused the instruction. */
export class FunderRejectedError extends Error {
  constructor(message: string, public readonly httpStatus?: number) {
    super(message);
    this.name = "FunderRejectedError";
  }
}
