import { NextResponse } from "next/server";
import type { output, ZodTypeAny } from "zod";
import { AppError } from "./errors";

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status });
}

export function jsonError(
  message: string,
  status = 400,
  code = "BAD_REQUEST",
  details?: unknown,
): NextResponse {
  return NextResponse.json({ error: { message, code, details } }, { status });
}

interface ZodIssueLike {
  path: Array<string | number>;
  message: string;
}

export async function readJson<S extends ZodTypeAny>(
  request: Request,
  schema: S,
): Promise<output<S>> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new AppError("Request body must be valid JSON.", 400, "BAD_JSON");
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((issue: ZodIssueLike) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    throw new AppError(issues[0]?.message ?? "Invalid input.", 422, "VALIDATION", issues);
  }
  return parsed.data;
}

export function route(handler: () => Promise<NextResponse>): Promise<NextResponse> {
  return handler().catch((error: unknown) => {
    if (error instanceof AppError) {
      return jsonError(error.message, error.status, error.code, error.details);
    }
    console.error("[api] Unhandled error:", error);
    return jsonError("Something went wrong on the server. Please try again.", 500, "INTERNAL");
  });
}

export function requireQuery(
  request: Request,
  key: string,
): string | null {
  const url = new URL(request.url);
  const value = url.searchParams.get(key);
  return value && value.length > 0 ? value : null;
}

export function parseOptionalDateKey(request: Request, key = "dateKey"): string | null {
  const value = requireQuery(request, key);
  if (!value) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new AppError(`${key} must be YYYY-MM-DD`, 422, "VALIDATION");
  }
  return value;
}
