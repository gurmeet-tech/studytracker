"use client";

export interface ApiError {
  message: string;
  code: string;
  details?: unknown;
}

export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(error: ApiError, status: number) {
    super(error.message);
    this.name = "ApiRequestError";
    this.status = status;
    this.code = error.code;
    this.details = error.details;
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  let payload: { data?: T; error?: ApiError } | null = null;
  try {
    payload = await response.json();
  } catch {
    throw new ApiRequestError(
      { message: "The server returned an unreadable response.", code: "BAD_RESPONSE" },
      response.status,
    );
  }
  if (!response.ok || !payload || payload.error) {
    throw new ApiRequestError(
      payload?.error ?? { message: "Request failed.", code: "REQUEST_FAILED" },
      response.status,
    );
  }
  return payload.data as T;
}

export const api = {
  get: <T>(url: string) => request<T>(url),
  post: <T>(url: string, body: unknown) =>
    request<T>(url, { method: "POST", body: JSON.stringify(body) }),
  patch: <T>(url: string, body: unknown) =>
    request<T>(url, { method: "PATCH", body: JSON.stringify(body) }),
  delete: <T>(url: string) => request<T>(url, { method: "DELETE" }),
};

export function errorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong.";
}
