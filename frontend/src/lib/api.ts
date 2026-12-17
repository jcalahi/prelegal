/** An error response from the backend, with its user-facing message when there is one. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/**
 * POSTs JSON to a backend endpoint (same origin, e.g. "/api/chat") and returns the JSON reply.
 * Throws ApiError for error responses, using the backend's "detail" message when it is text.
 */
export async function postJson<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    const data: unknown = await response.json().catch(() => null);
    const detail = (data as { detail?: unknown } | null)?.detail;
    throw new ApiError(response.status, typeof detail === "string" ? detail : "Something went wrong. Please try again.");
  }
  return (await response.json()) as T;
}
