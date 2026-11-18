import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { env } from '../config/env';
import { ApiError, NetworkError, TimeoutError } from './errors';
import { getAccessToken, setAccessToken } from './token';
import type { ApiErrorBody } from '../types/apiError';
import type { QueryValue, RequestOptions } from '../types/http';

declare module 'axios' {
  interface AxiosRequestConfig {
    skipAuth?: boolean;
  }
}

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

function cleanQuery(query?: Record<string, QueryValue>) {
  if (!query) {
    return undefined;
  }

  return Object.fromEntries(
    Object.entries(query).filter(([, value]) => value !== undefined && value !== null),
  );
}

function isErrorBody(value: unknown): value is ApiErrorBody {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeError(error: unknown): Error {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error ? error : new NetworkError();
  }

  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return new TimeoutError();
  }

  if (error.code === 'ERR_CANCELED') {
    return error;
  }

  if (error.response) {
    const data = error.response.data;
    return new ApiError(
      error.response.status,
      isErrorBody(data) ? data : null,
      `Request failed with status ${error.response.status}`,
    );
  }

  return new NetworkError(error.message);
}

export const http = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: env.apiTimeoutMs,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

http.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
  if (!config.skipAuth) {
    const token = await getAccessToken();
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`);
    }
  }

  return config;
});

http.interceptors.response.use(
  response => response,
  async (error: AxiosError) => {
    const expiredSession = error.response?.status === 401 && error.config?.skipAuth !== true;

    if (expiredSession) {
      await setAccessToken(null);
      onUnauthorized?.();
    }

    return Promise.reject(normalizeError(error));
  },
);

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    method = 'GET',
    body,
    headers,
    query,
    signal,
    auth = true,
    timeoutMs,
  } = options;

  const response = await http.request<T>({
    url: path,
    method,
    data: body,
    headers,
    params: cleanQuery(query),
    signal,
    timeout: timeoutMs,
    skipAuth: auth === false,
  });

  return response.data;
}

export const api = {
  get: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'GET' }),

  post: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'POST', body }),

  put: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'PUT', body }),

  patch: <T>(path: string, body?: unknown, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'PATCH', body }),

  delete: <T>(path: string, options?: Omit<RequestOptions, 'method' | 'body'>) =>
    request<T>(path, { ...options, method: 'DELETE' }),
};