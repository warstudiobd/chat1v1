/**
 * Client for the staff endpoints on the NestJS backend. The admin token is kept in
 * localStorage and sent as a Bearer token. Staff sign in at /api/auth/admin/login.
 */

export type AdminRole = "MAIN_ADMIN" | "OFFICIAL" | "AGENCY" | "COIN_SELLER";

export type AdminSession = { token: string; role: AdminRole; username: string };

const SESSION_KEY = "lol.admin.session";

export function getSession(): AdminSession | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AdminSession;
  } catch {
    return null;
  }
}

export function setSession(session: AdminSession | null) {
  if (typeof window === "undefined") return;
  if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  else window.localStorage.removeItem(SESSION_KEY);
}

export class AdminApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Options = { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown };

export async function adminApi<T>(path: string, opts: Options = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers["content-type"] = "application/json";
  const session = getSession();
  if (session) headers.authorization = `Bearer ${session.token}`;

  const res = await fetch(path, {
    method: opts.method ?? (opts.body !== undefined ? "POST" : "GET"),
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const raw = data?.message;
    const message = Array.isArray(raw) ? raw.join(", ") : raw ?? `Request failed (${res.status})`;
    if (res.status === 401) setSession(null);
    throw new AdminApiError(res.status, message);
  }
  return data as T;
}

/** Uploads an animation or image. The backend returns the stored URL and detected type. */
export async function uploadAnimation(file: File): Promise<{ url: string; detectedType: "SVGA" | "LOTTIE" | "IMAGE" }> {
  const session = getSession();
  const form = new FormData();
  form.append("file", file);
  const res = await fetch("/api/admin/uploads/animation", {
    method: "POST",
    headers: session ? { authorization: `Bearer ${session.token}` } : {},
    body: form,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const raw = data?.message;
    throw new AdminApiError(res.status, Array.isArray(raw) ? raw.join(", ") : raw ?? "Upload failed");
  }
  return data;
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : "Something went wrong";
}
