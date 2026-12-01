import { API_BASE_URL, IS_MOCK } from "@/config/env";
import type { ApiError } from "@/types";
import { clearSession, getAccessToken } from "@/lib/session";

/**
 * Thin HTTP client for the Spring Boot REST API.
 *
 * Every service module funnels real-API traffic through here so that auth
 * headers, error normalisation, JSON parsing and session-expiry handling live
 * in exactly one place.
 *
 * NOTE: the backend is the only authority for authorisation. Route guards in
 * this frontend are a usability affordance, not a security control.
 */

export class ApiRequestError extends Error implements ApiError {
  status: number;
  code: string;
  fieldErrors?: Record<string, string>;

  constructor(error: ApiError) {
    super(error.message);
    this.name = "ApiRequestError";
    this.status = error.status;
    this.code = error.code;
    this.fieldErrors = error.fieldErrors;
  }
}

/** Listeners notified when the backend reports the session is no longer valid. */
type ExpiredListener = () => void;
const expiredListeners = new Set<ExpiredListener>();

export function onSessionExpired(listener: ExpiredListener): () => void {
  expiredListeners.add(listener);
  return () => expiredListeners.delete(listener);
}

function notifyExpired(): void {
  clearSession();
  expiredListeners.forEach((listener) => listener());
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  /** Query-string parameters; nullish values are dropped. */
  query?: Record<string, string | number | boolean | undefined | null>;
  /** Skip the Authorization header (used by public endpoints). */
  anonymous?: boolean;
}

function buildUrl(path: string, query?: RequestOptions["query"]): string {
  const base = path.startsWith("http") ? path : `${API_BASE_URL}${path}`;
  if (!query) return base;
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, String(value));
    }
  });
  const qs = params.toString();
  return qs ? `${base}${base.includes("?") ? "&" : "?"}${qs}` : base;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, query, anonymous, headers, ...rest } = options;

  const finalHeaders = new Headers(headers);
  finalHeaders.set("Accept", "application/json");
  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders.set("Content-Type", "application/json");
  }

  if (!anonymous) {
    const token = getAccessToken();
    if (token) finalHeaders.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      ...rest,
      headers: finalHeaders,
      body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (cause) {
    throw new ApiRequestError({
      status: 0,
      code: "NETWORK_ERROR",
      message:
        "We could not reach the MediBridge AI service. Check your connection and try again.",
    });
  }

  if (response.status === 204) return undefined as T;

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload: unknown = isJson ? await response.json().catch(() => null) : await response.text();

  if (!response.ok) {
    if (response.status === 401) notifyExpired();

    const err = payload as Partial<ApiError> | null;
    throw new ApiRequestError({
      status: response.status,
      code: err?.code ?? `HTTP_${response.status}`,
      message:
        err?.message ??
        "Something went wrong while processing your request. Please try again.",
      fieldErrors: err?.fieldErrors,
    });
  }

  return payload as T;
}

export const http = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "POST", body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, { ...options, method: "DELETE" }),
};

/** True when the app is running against the bundled demonstration layer. */
export const USING_MOCK = IS_MOCK;
