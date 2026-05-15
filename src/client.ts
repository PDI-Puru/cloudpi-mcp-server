import axios, { AxiosInstance, AxiosError } from 'axios';

const BASE_URL = process.env.CLOUDPI_BASE_URL ?? 'http://localhost:5001';
const JWT_TOKEN = process.env.CLOUDPI_JWT_TOKEN ?? '';

export const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${JWT_TOKEN}`,
  },
  timeout: 30_000,
});

// Normalise API errors into clean messages for MCP tool responses
api.interceptors.response.use(
  (res) => res,
  (err: AxiosError) => {
    const status = err.response?.status ?? 0;
    const data = err.response?.data as Record<string, unknown> | undefined;
    const message = (data?.error as string) ?? (data?.message as string) ?? err.message;
    throw new Error(`CloudPi API error ${status}: ${message}`);
  },
);

export function setToken(token: string): void {
  api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
}
