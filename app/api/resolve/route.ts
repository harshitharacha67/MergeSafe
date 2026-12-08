import { resolve, FEATURES, type Row } from "@/lib/er";
const fail = (error: string) => Response.json({ error }, { status: 400 });

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const rows: unknown = body?.rows, threshold = Number(body?.threshold);
  if (!Array.isArray(rows) || rows.length < 2 || rows.length > 500) return fail("Send between 2 and 500 records.");
  if (!(threshold > 0 && threshold < 1)) return fail("Threshold must be between 0 and 1.");
  const clean = rows.map((r) => Object.fromEntries(FEATURES.map((k) => [k, String(r?.[k] ?? "").slice(0, 120)])) as Row);
  if (clean.some((r) => !r.name.trim())) return fail("Every record needs a name.");
  return Response.json(resolve(clean, threshold)); // nothing is stored
}
