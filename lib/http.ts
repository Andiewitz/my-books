export function getOrigin(req: { headers: Record<string, unknown> }): string {
  const host = typeof req.headers.host === "string" ? req.headers.host : "localhost";
  const proto =
    typeof req.headers["x-forwarded-proto"] === "string"
      ? req.headers["x-forwarded-proto"]
      : "http";
  return `${proto}://${host}`;
}

export function param(
  req: {
    params?: Record<string, string>;
    query?: Record<string, unknown>;
  },
  name: string
): string | null {
  const fromParams = req.params?.[name];
  if (fromParams) return fromParams;
  const fromQuery = req.query?.[name];
  if (typeof fromQuery === "string") return fromQuery;
  if (Array.isArray(fromQuery) && typeof fromQuery[0] === "string") return fromQuery[0];
  return null;
}

export function methodGuard(
  req: { method?: string },
  res: { status: (code: number) => { json: (body: unknown) => void } },
  method: string
): boolean {
  if (req.method !== method) {
    res.status(405).json({ error: `Method not allowed. Use ${method}.` });
    return false;
  }
  return true;
}
