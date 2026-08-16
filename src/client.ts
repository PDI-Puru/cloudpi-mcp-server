import axios, { AxiosError, AxiosInstance } from 'axios';
import type { CloudPiConfig } from './config.js';

export interface CloudPiClient {
  get<T = unknown>(path: string, params?: Record<string, unknown>): Promise<T>;
  post<T = unknown>(path: string, body?: unknown): Promise<T>;
  put<T = unknown>(path: string, body?: unknown): Promise<T>;
  patch<T = unknown>(path: string, body?: unknown): Promise<T>;
}

export function resolveApiPath(path: string, apiPrefix: string): string {
  if (!path.startsWith('/')) {
    path = `/${path}`;
  }
  if (!apiPrefix || path.startsWith('/api/')) {
    return path;
  }
  return `${apiPrefix}${path}`;
}

function extractApiMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== 'object') return fallback;
  const record = data as Record<string, unknown>;
  for (const key of ['error', 'message', 'detail', 'title']) {
    const value = record[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return fallback;
}

export function formatApiError(err: AxiosError): Error {
  const status = err.response?.status ?? 0;
  const message = extractApiMessage(err.response?.data, err.message);
  return new Error(`CloudPi API error ${status}: ${message}`);
}

export function createAxiosInstance(config: CloudPiConfig): AxiosInstance {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (config.token) {
    headers.Authorization = `Bearer ${config.token}`;
  }

  const instance = axios.create({
    baseURL: config.baseUrl,
    headers,
    timeout: config.timeoutMs,
  });

  instance.interceptors.response.use(
    (res) => res,
    (err: AxiosError) => {
      throw formatApiError(err);
    },
  );

  return instance;
}

export function createClient(config: CloudPiConfig, axiosInstance?: AxiosInstance): CloudPiClient {
  const http = axiosInstance ?? createAxiosInstance(config);

  const path = (raw: string) => resolveApiPath(raw, config.apiPrefix);

  return {
    async get<T>(rawPath: string, params?: Record<string, unknown>): Promise<T> {
      const { data } = await http.get<T>(path(rawPath), { params });
      return data;
    },
    async post<T>(rawPath: string, body?: unknown): Promise<T> {
      const { data } = await http.post<T>(path(rawPath), body ?? {});
      return data;
    },
    async put<T>(rawPath: string, body?: unknown): Promise<T> {
      const { data } = await http.put<T>(path(rawPath), body ?? {});
      return data;
    },
    async patch<T>(rawPath: string, body?: unknown): Promise<T> {
      const { data } = await http.patch<T>(path(rawPath), body ?? {});
      return data;
    },
  };
}
