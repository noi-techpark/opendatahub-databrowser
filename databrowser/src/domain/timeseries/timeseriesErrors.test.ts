// SPDX-FileCopyrightText: NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { AxiosError, AxiosHeaders, CanceledError } from 'axios';
import { describe, expect, it } from 'vitest';
import {
  errorReason,
  isQuotaError,
  isRetriable,
  TimeseriesQuotaError,
  TimeseriesRequestError,
  toTimeseriesError,
} from './timeseriesErrors';

const axiosError = (status: number, data: unknown) =>
  new AxiosError('failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    statusText: '',
    data,
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

describe('toTimeseriesError', () => {
  it('maps the recorded 429 of the anonymous policy to a quota error', () => {
    const err = toTimeseriesError(
      axiosError(429, {
        policy: 'Anonymous',
        hint: 'https://github.com/noi-techpark/odh-docs/wiki/Api-Quota',
        message: 'You have exceeded the date range limit of 5 days',
      })
    );
    expect(isQuotaError(err)).toBe(true);
    expect(err).toMatchObject({
      reason: 'quota-exceeded',
      policy: 'Anonymous',
      detail: 'You have exceeded the date range limit of 5 days',
      message: 'You have exceeded the date range limit of 5 days',
    });
  });

  it('reads a 429 body that arrives as text, and one without a body', () => {
    const text = toTimeseriesError(
      axiosError(429, '{"policy":"Anonymous","message":"slow down"}')
    );
    expect(text).toMatchObject({ policy: 'Anonymous', message: 'slow down' });
    const empty = toTimeseriesError(axiosError(429, undefined));
    expect(isQuotaError(empty)).toBe(true);
    expect(empty).toMatchObject({
      reason: 'quota-exceeded',
      message: 'quota-exceeded',
    });
  });

  it('maps another status to a request error with the API message', () => {
    const err = toTimeseriesError(
      axiosError(400, { code: 400, message: 'Syntax error in WHERE-clause' })
    );
    expect(err).toBeInstanceOf(TimeseriesRequestError);
    expect(err).toMatchObject({
      reason: 'request-failed',
      status: 400,
      detail: 'Syntax error in WHERE-clause',
    });
  });

  it('keeps our own errors and plain errors', () => {
    const quota = new TimeseriesQuotaError('range-too-long');
    expect(toTimeseriesError(quota)).toBe(quota);
    const plain = new Error('boom');
    expect(toTimeseriesError(plain)).toBe(plain);
    expect(toTimeseriesError('text')).toMatchObject({ reason: 'unknown' });
    const canceled = new CanceledError();
    expect(toTimeseriesError(canceled)).toBe(canceled);
  });
});

describe('isRetriable', () => {
  it('retries a failure without a status and a 5xx', () => {
    expect(isRetriable(new Error('network'))).toBe(true);
    expect(
      isRetriable(toTimeseriesError(new AxiosError('Network Error')))
    ).toBe(true);
    expect(isRetriable(toTimeseriesError(axiosError(500, 'oops')))).toBe(true);
    expect(isRetriable(toTimeseriesError(axiosError(503, undefined)))).toBe(
      true
    );
  });

  it('never retries a 4xx, a quota refusal, our own range refusal or a cancel', () => {
    for (const status of [400, 401, 403, 404, 429]) {
      expect(isRetriable(toTimeseriesError(axiosError(status, {})))).toBe(
        false
      );
    }
    expect(isRetriable(new TimeseriesQuotaError('range-too-long'))).toBe(false);
    expect(isRetriable(new TimeseriesRequestError('invalid-range'))).toBe(
      false
    );
    expect(isRetriable(new CanceledError())).toBe(false);
  });
});

describe('errorReason', () => {
  it('is the reason code of a timeseries error', () => {
    expect(errorReason(new TimeseriesQuotaError('range-too-long'))).toBe(
      'range-too-long'
    );
    expect(errorReason(new TimeseriesQuotaError('quota-exceeded'))).toBe(
      'quota-exceeded'
    );
    expect(
      errorReason(new TimeseriesRequestError('request-failed', { status: 500 }))
    ).toBe('request-failed');
  });

  it('is unknown for any other error', () => {
    expect(errorReason(new Error('boom'))).toBe('unknown');
    expect(errorReason(undefined)).toBe('unknown');
  });
});
