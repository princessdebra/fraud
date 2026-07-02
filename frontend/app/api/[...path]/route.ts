import { NextRequest } from "next/server";

// Node runtime + no caching: this is a streaming reverse proxy to FastAPI.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BACKEND = process.env.API_URL || "http://localhost:8000";
// Scoring a large file can take ~30–60s; allow well beyond the old 30s proxy cap.
const TIMEOUT_MS = 180_000;

async function proxy(req: NextRequest, { params }: { params: { path: string[] } }) {
  const target = `${BACKEND}/${(params.path ?? []).join("/")}${req.nextUrl.search}`;

  const headers = new Headers(req.headers);
  headers.delete("host");
  headers.delete("content-length"); // let undici recompute for the streamed body

  const hasBody = !["GET", "HEAD"].includes(req.method);

  // `duplex` is required by undici to stream a request body but isn't in lib.dom types.
  const init: RequestInit & { duplex?: "half" } = {
    method: req.method,
    headers,
    body: hasBody ? req.body : undefined,
    duplex: "half",
    redirect: "manual",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  };

  let resp: Response;
  try {
    resp = await fetch(target, init);
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    return Response.json(
      { detail: timedOut ? "The request timed out. Try a smaller file." : "Backend unreachable." },
      { status: timedOut ? 504 : 502 }
    );
  }

  // Forward response, preserving every Set-Cookie (login sets two).
  const out = new Headers();
  resp.headers.forEach((value, key) => {
    const k = key.toLowerCase();
    if (["set-cookie", "content-encoding", "content-length", "transfer-encoding"].includes(k)) return;
    out.set(key, value);
  });
  const getSetCookie = (resp.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie;
  for (const c of getSetCookie?.call(resp.headers) ?? []) out.append("set-cookie", c);

  return new Response(resp.body, { status: resp.status, headers: out });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
