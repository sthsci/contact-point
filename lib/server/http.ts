import { DomainError } from "../domain";

export function privateJson(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function readJsonWrite(
  request: Request,
  limit = 250000,
): Promise<Record<string, unknown>> {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    throw new DomainError("Cross-site writes are not allowed.", 403);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new DomainError("Send a JSON request.", 415);
  if (Number(request.headers.get("content-length") || 0) > limit)
    throw new DomainError("The request is too large.", 413);
  const reader = request.body?.getReader();
  if (!reader) throw new DomainError("The request is empty.");
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > limit) {
      await reader.cancel();
      throw new DomainError("The request is too large.", 413);
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new DomainError("The request contains invalid JSON.");
  }
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new DomainError("Invalid request.");
  return body as Record<string, unknown>;
}
