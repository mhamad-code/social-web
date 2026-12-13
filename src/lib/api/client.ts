import { getToken, notifyAuthExpired } from "../session";

// The single base URL of the Meta API. No other backend is called.
export const API_BASE = "https://meta-api.mhamra148.workers.dev/api/v1";
// Production talks to the API directly. `vite dev` uses a proxy because the API
// only allows CORS from its production origin.
export const REQUEST_BASE = import.meta.env.DEV ? "/fwd" : API_BASE;

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export type Method = "GET" | "POST" | "PUT" | "DELETE";
export type Query = Record<string, string | number | boolean | null | undefined>;

export type RequestOptions = {
  method?: Method;
  json?: unknown;
  form?: FormData;
  query?: Query;
  auth?: boolean;
  signal?: AbortSignal;
};

function buildUrl(path: string, query?: Query) {
  const url = new URL(`${REQUEST_BASE}${path}`, window.location.origin);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === "") continue;
    url.searchParams.set(key, String(value));
  }
  return url.toString();
}

// Reads the documented error shape ({ message }) and falls back to the status.
async function readError(response: Response) {
  const payload = await response.json().catch(() => null) as { message?: unknown; error?: unknown } | null;
  const message = typeof payload?.message === "string" ? payload.message : typeof payload?.error === "string" ? payload.error : "";
  return message || `فشل الطلب (${response.status}).`;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", json, form, query, auth = true, signal } = options;
  const token = auth ? getToken() : null;
  if (auth && !token) throw new ApiError(401, "يجب تسجيل الدخول للمتابعة.");

  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  // JSON and FormData bodies must never share a content type; the browser sets
  // the multipart boundary itself when the body is a FormData instance.
  if (json !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: json !== undefined ? JSON.stringify(json) : form,
      signal,
    });
  } catch (error) {
    if ((error as { name?: string }).name === "AbortError") throw error;
    throw new ApiError(0, "تعذّر الاتصال بالخادم. تحقّق من اتصالك بالإنترنت.");
  }

  if (response.status === 401) {
    const message = await readError(response);
    if (auth) notifyAuthExpired();
    throw new ApiError(401, message);
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    const body = payload as { message?: unknown; error?: unknown } | string | null;
    const message = typeof body === "string" ? body : typeof body?.message === "string" ? body.message : typeof body?.error === "string" ? body.error : "";
    throw new ApiError(response.status, message || `فشل الطلب (${response.status}).`);
  }

  return (payload ?? {}) as T;
}

// Removes undefined, null and empty values so an untouched form field is not
// sent as an empty string to the API.
export function toForm(values: Record<string, string | number | boolean | File | Blob | null | undefined>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === null || value === "") continue;
    if (value instanceof Blob) {
      const name = value instanceof File && value.name ? value.name : "upload";
      data.append(key, value, name);
    } else {
      data.append(key, String(value));
    }
  }
  return data;
}

export type Page<T> = { items: T[]; page: number; lastPage: number };

type Envelope = { data?: unknown; meta?: { last_page?: unknown }; last_page?: unknown };

// Documents every list response as { data, meta: { last_page } }, but accepts a
// bare array too so one odd endpoint cannot break a page.
export function toPage<T>(payload: unknown, page: number): Page<T> {
  const envelope = (payload ?? {}) as Envelope;
  let items: unknown = envelope.data;
  if (items && !Array.isArray(items) && typeof items === "object") {
    const nested = items as { data?: unknown };
    if (Array.isArray(nested.data)) items = nested.data;
  }
  if (!Array.isArray(items) && Array.isArray(payload)) items = payload;
  const rawLast = envelope.meta?.last_page ?? envelope.last_page;
  const lastPage = Number.isFinite(Number(rawLast)) ? Math.max(1, Number(rawLast)) : 1;
  return { items: Array.isArray(items) ? (items as T[]) : [], page, lastPage };
}

// Most single-resource responses wrap the object in "data".
export function unwrapData<T>(payload: unknown): T {
  if (payload && typeof payload === "object" && "data" in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}
