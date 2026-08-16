export type TransportKind = 'stdio' | 'http';

export interface CloudPiConfig {
  baseUrl: string;
  token: string;
  timeoutMs: number;
  /** Prepended to `/v1/...` paths. Use `/api` when the backend is mounted at `/api/v1`. */
  apiPrefix: string;
  transport: TransportKind;
  httpHost: string;
  httpPort: number;
}

function firstEnv(env: NodeJS.ProcessEnv, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = env[key];
    if (value !== undefined && value.trim() !== '') {
      return value.trim();
    }
  }
  return undefined;
}

function parsePort(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid HTTP port: ${value}`);
  }
  return parsed;
}

function parseTimeout(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`Invalid timeout (ms): ${value}`);
  }
  return parsed;
}

function parseTransport(value: string | undefined): TransportKind {
  const normalized = (value ?? 'stdio').trim().toLowerCase();
  if (normalized === 'stdio' || normalized === 'http') {
    return normalized;
  }
  throw new Error(`Invalid CLOUDPI_MCP_TRANSPORT: ${value}. Use stdio or http.`);
}

function normalizePrefix(value: string | undefined): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (trimmed === '/' || trimmed === '') return '';
  return trimmed.startsWith('/') ? trimmed.replace(/\/+$/, '') : `/${trimmed.replace(/\/+$/, '')}`;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): CloudPiConfig {
  const baseUrl = (firstEnv(env, ['CLOUDPI_BASE_URL', 'CLOUDPI_API_URL']) ?? 'http://localhost:5001').replace(
    /\/+$/,
    '',
  );

  return {
    baseUrl,
    token: firstEnv(env, ['CLOUDPI_JWT_TOKEN', 'CLOUDPI_API_TOKEN', 'CLOUDPI_TOKEN']) ?? '',
    timeoutMs: parseTimeout(env.CLOUDPI_TIMEOUT_MS, 30_000),
    apiPrefix: normalizePrefix(env.CLOUDPI_API_PREFIX),
    transport: parseTransport(env.CLOUDPI_MCP_TRANSPORT),
    httpHost: firstEnv(env, ['CLOUDPI_MCP_HTTP_HOST']) ?? '127.0.0.1',
    httpPort: parsePort(env.CLOUDPI_MCP_HTTP_PORT, 3333),
  };
}

export function assertAuthConfigured(config: CloudPiConfig): void {
  if (!config.token) {
    console.error(
      'Warning: CLOUDPI_JWT_TOKEN (or CLOUDPI_API_TOKEN) is not set. Authenticated CloudPi calls will fail.',
    );
  }
}
