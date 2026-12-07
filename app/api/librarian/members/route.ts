import { sql } from "@/lib/db";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const s = await getSession();
  if (!s || s.role !== "librarian") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const b = await req.json();
  const need = ["category", "erpId", "fullName", "email", "password"];
  for (const k of need) {
    if (!b[k] || !String(b[k]).trim()) {
      return Response.json({ error: "Category, ERP ID, name, email and password are required" }, { status: 400 });
    }
  }
  const batch = b.batchYear ? Number(b.batchYear) : null;
  if (batch !== null && !Number.isInteger(batch)) {
    return Response.json({ error: "Batch year must be a number" }, { status: 400 });
  }

  try {
    await sql`
      SELECT register_member(
        ${b.category}, ${String(b.erpId).trim()}, ${String(b.fullName).trim()},
        ${String(b.email).trim()}, ${b.phone || null}, ${b.password},
        ${b.program || null}, ${batch}::int,
        ${b.department || null}, ${b.designation || null}, ${b.contractEnd || null}::date
      )`;
    return Response.json({ message: `Registered ${b.fullName}. Login: ${b.erpId}` });
  } catch (e) {
    if ((e as { code?: string }).code === "23505") {
      return Response.json({ error: "ERP ID or email is already registered" }, { status: 400 });
    }
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
