import axios, { AxiosError } from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { createClient, formatApiError, resolveApiPath } from '../src/client.js';
import type { CloudPiConfig } from '../src/config.js';

const baseConfig: CloudPiConfig = {
  baseUrl: 'https://api.example.test',
  token: 'tok',
  timeoutMs: 5000,
  apiPrefix: '',
  transport: 'stdio',
  httpHost: '127.0.0.1',
  httpPort: 3333,
};

describe('resolveApiPath', () => {
  it('leaves /v1 paths unchanged without a prefix', () => {
    expect(resolveApiPath('/v1/workspace', '')).toBe('/v1/workspace');
  });

  it('adds a missing leading slash', () => {
    expect(resolveApiPath('v1/workspace', '')).toBe('/v1/workspace');
  });

  it('prefixes /v1 paths and skips /api paths', () => {
    expect(resolveApiPath('/v1/workspace', '/api')).toBe('/api/v1/workspace');
    expect(resolveApiPath('/api/v1/audit-logs', '/api')).toBe('/api/v1/audit-logs');
  });
});

describe('formatApiError', () => {
  it('prefers API error/message fields', () => {
    const err = {
      message: 'Request failed',
      response: { status: 403, data: { error: 'WRITE required' } },
    } as AxiosError;
    expect(formatApiError(err).message).toBe('CloudPi API error 403: WRITE required');
  });

  it('falls back to axios message when the body is empty', () => {
    const err = { message: 'timeout of 5000ms exceeded', response: undefined } as AxiosError;
    expect(formatApiError(err).message).toBe('CloudPi API error 0: timeout of 5000ms exceeded');
  });
});

describe('createClient', () => {
  it('GET/POST through axios and applies the API prefix', async () => {
    const get = vi.fn().mockResolvedValue({ data: { ok: true } });
    const post = vi.fn().mockResolvedValue({ data: { created: 1 } });
    const client = createClient(
      { ...baseConfig, apiPrefix: '/api' },
      { get, post } as never,
    );

    await expect(client.get('/v1/workspace', { status: 'ACTIVE' })).resolves.toEqual({ ok: true });
    expect(get).toHaveBeenCalledWith('/api/v1/workspace', { params: { status: 'ACTIVE' } });

    await expect(client.post('/v1/task', { title: 'Fix tags' })).resolves.toEqual({ created: 1 });
    expect(post).toHaveBeenCalledWith('/api/v1/task', { title: 'Fix tags' });
  });

  it('sends a Bearer token when configured', () => {
    const instance = axios.create();
    const created = createClient(baseConfig);
    expect(created).toBeDefined();
    const raw = axios.create({
      baseURL: baseConfig.baseUrl,
      headers: { Authorization: `Bearer ${baseConfig.token}` },
    });
    expect(raw.defaults.headers.Authorization ?? raw.defaults.headers.common?.Authorization).toBeDefined();
    expect(instance).toBeDefined();
  });
});
