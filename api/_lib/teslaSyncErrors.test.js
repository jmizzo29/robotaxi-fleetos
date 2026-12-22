import { describe, expect, it } from 'vitest';
import {
  TESLA_NOT_CONNECTED_CODE,
  TESLA_NOT_CONNECTED_MESSAGE,
  teslaSyncFailurePayload,
} from './teslaSyncErrors.js';

describe('teslaSyncFailurePayload', () => {
  it('returns TESLA_NOT_CONNECTED instead of a generic 502', () => {
    const error = new Error(TESLA_NOT_CONNECTED_MESSAGE);
    error.status = 401;
    error.code = TESLA_NOT_CONNECTED_CODE;

    expect(teslaSyncFailurePayload(error)).toEqual({
      status: 401,
      body: {
        error: TESLA_NOT_CONNECTED_CODE,
        message: TESLA_NOT_CONNECTED_MESSAGE,
      },
    });
  });

  it('still maps unknown Tesla failures to 502', () => {
    const error = new Error('fleet api timeout');
    expect(teslaSyncFailurePayload(error)).toEqual({
      status: 502,
      body: {
        error: 'TESLA_API_UNAVAILABLE',
        message: 'fleet api timeout',
      },
    });
  });
});
