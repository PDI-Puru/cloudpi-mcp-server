import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  it('applies defaults', () => {
    const config = loadConfig({});
    expect(config.baseUrl).toBe('http://localhost:5001');
    expect(config.token).toBe('');
    expect(config.timeoutMs).toBe(30_000);
    expect(config.apiPrefix).toBe('');
    expect(config.transport).toBe('stdio');
    expect(config.httpHost).toBe('127.0.0.1');
    expect(config.httpPort).toBe(3333);
  });

  it('reads aliases and normalizes URL/prefix', () => {
    const config = loadConfig({
      CLOUDPI_API_URL: 'https://api.cloudpi.ai/',
      CLOUDPI_API_TOKEN: 'secret-token',
      CLOUDPI_API_PREFIX: 'api/',
      CLOUDPI_TIMEOUT_MS: '15000',
      CLOUDPI_MCP_TRANSPORT: 'HTTP',
      CLOUDPI_MCP_HTTP_HOST: '0.0.0.0',
      CLOUDPI_MCP_HTTP_PORT: '8080',
    });
    expect(config.baseUrl).toBe('https://api.cloudpi.ai');
    expect(config.token).toBe('secret-token');
    expect(config.apiPrefix).toBe('/api');
    expect(config.timeoutMs).toBe(15_000);
    expect(config.transport).toBe('http');
    expect(config.httpHost).toBe('0.0.0.0');
    expect(config.httpPort).toBe(8080);
  });

  it('prefers CLOUDPI_JWT_TOKEN over aliases', () => {
    const config = loadConfig({
      CLOUDPI_JWT_TOKEN: 'jwt',
      CLOUDPI_API_TOKEN: 'api',
    });
    expect(config.token).toBe('jwt');
  });

  it('rejects invalid transport and port', () => {
    expect(() => loadConfig({ CLOUDPI_MCP_TRANSPORT: 'sse' })).toThrow(/stdio or http/);
    expect(() => loadConfig({ CLOUDPI_MCP_HTTP_PORT: '0' })).toThrow(/Invalid HTTP port/);
    expect(() => loadConfig({ CLOUDPI_TIMEOUT_MS: '-1' })).toThrow(/Invalid timeout/);
  });
});
