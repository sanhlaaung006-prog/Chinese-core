// Typed errors. Every failure in this codebase is one of these, with a stable
// code, so the UI can translate it and a test can assert on it.
//
// A thrown string cannot be caught by code, only by a human reading a log. These
// are classes so `instanceof` works across module boundaries.

export class AppError extends Error {
  /**
   * @param {string} code stable lower_snake_case identifier
   * @param {string} message human-readable, safe to show a user
   * @param {number} status HTTP status
   * @param {Record<string, unknown>} [details]
   */
  constructor(code, message, status = 400, details = {}) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.details = details;
  }

  toJSON() {
    return { error: this.code, message: this.message, ...this.details };
  }
}

/** A request was well formed but not allowed in the current state. */
/** @type {(from:string, to:string) => AppError} */
export const invalidState = (from, to) =>
  new AppError('invalid_state', `Cannot move from ${from} to ${to}.`, 409, { from, to });

/** @type {(what:string) => AppError} */
export const notFound = (what) => new AppError('not_found', `${what} not found.`, 404);

/** @type {(field:string, why?:string) => AppError} */
export const invalid = (field, why) =>
  new AppError('invalid_input', why || `${field} is not valid.`, 400, { field });

/** @type {(retryAfterSec:number) => AppError} */
export const rateLimited = (retryAfterSec) =>
  new AppError('rate_limited', 'Too many requests. Please wait a moment.', 429, {
    retry_after_sec: retryAfterSec,
  });

/** @type {(ruleCodes:string[]) => AppError} */
export const refused = (ruleCodes) =>
  new AppError(
    'refused_by_rules',
    'This listing cannot be published. See the reasons below.',
    422,
    { rule_codes: ruleCodes },
  );

/** @type {(what:string) => AppError} */
export const duplicate = (what) => new AppError('duplicate', `${what} already exists.`, 409);

/** @type {(what:string) => AppError} */
export const unavailable = (what) => new AppError('unavailable', `${what} is unavailable.`, 503);

/** @type {(reason:string) => AppError} */
export const escalationRequired = (reason) =>
  new AppError('escalation_required', 'A person needs to look at this.', 409, { reason });
