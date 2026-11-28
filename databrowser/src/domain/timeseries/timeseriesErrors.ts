// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import axios from 'axios';

// Codes, not texts: the UI words them
export type QuotaReason = 'range-too-long' | 'quota-exceeded';
// no-distribution: a series named without its distribution that no
// distribution of the catalog holds
export type RequestReason =
  'invalid-range' | 'request-failed' | 'no-distribution' | 'unknown';

// The client refused a range over the limit before sending it, or the API
// answered 429. `detail` is the API's own text
export class TimeseriesQuotaError extends Error {
  readonly reason: QuotaReason;
  readonly policy?: string;
  readonly hint?: string;
  readonly detail?: string;

  constructor(
    reason: QuotaReason,
    options: { policy?: string; hint?: string; detail?: string } = {}
  ) {
    super(options.detail ?? reason);
    this.name = 'TimeseriesQuotaError';
    this.reason = reason;
    this.policy = options.policy;
    this.hint = options.hint;
    this.detail = options.detail;
  }
}

export class TimeseriesRequestError extends Error {
  readonly reason: RequestReason;
  readonly status?: number;
  readonly detail?: string;

  constructor(
    reason: RequestReason,
    options: { status?: number; detail?: string; cause?: unknown } = {}
  ) {
    super(options.detail ?? reason, { cause: options.cause });
    this.name = 'TimeseriesRequestError';
    this.reason = reason;
    this.status = options.status;
    this.detail = options.detail;
  }
}

export const isQuotaError = (err: unknown): err is TimeseriesQuotaError =>
  err instanceof TimeseriesQuotaError;

// A transport failure or a 5xx may pass; a refusal repeats itself
export const isRetriable = (err: unknown): boolean => {
  if (axios.isCancel(err) || err instanceof TimeseriesQuotaError) return false;
  if (err instanceof TimeseriesRequestError) {
    return (
      err.reason !== 'invalid-range' &&
      (err.status == null || err.status >= 500)
    );
  }
  return true;
};

interface ErrorBody {
  policy?: string;
  hint?: string;
  message?: string;
  description?: string;
}

const asBody = (data: unknown): ErrorBody => {
  if (typeof data === 'string') {
    try {
      return asBody(JSON.parse(data));
    } catch {
      return { message: data };
    }
  }
  return data != null && typeof data === 'object' ? (data as ErrorBody) : {};
};

export const toTimeseriesError = (err: unknown): Error => {
  if (
    err instanceof TimeseriesQuotaError ||
    err instanceof TimeseriesRequestError ||
    axios.isCancel(err)
  ) {
    return err as Error;
  }
  if (axios.isAxiosError(err)) {
    const status = err.response?.status;
    const body = asBody(err.response?.data);
    if (status === 429) {
      return new TimeseriesQuotaError('quota-exceeded', {
        policy: body.policy,
        hint: body.hint,
        detail: body.message,
      });
    }
    return new TimeseriesRequestError('request-failed', {
      status,
      detail: body.message ?? body.description ?? err.message,
      cause: err,
    });
  }
  return err instanceof Error
    ? err
    : new TimeseriesRequestError('unknown', { cause: err });
};

// What the UI words an error by; anything else is unknown
export const errorReason = (err: unknown): QuotaReason | RequestReason =>
  err instanceof TimeseriesQuotaError || err instanceof TimeseriesRequestError
    ? err.reason
    : 'unknown';
