import { sql } from "@/lib/db";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const s = await getSession();
  if (!s || s.role !== "librarian") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const { fineId } = await req.json();
  const id = Number(fineId);
  if (!Number.isInteger(id)) {
    return Response.json({ error: "Invalid fine" }, { status: 400 });
  }
  const rows = await sql`
    UPDATE fine SET paid_on = CURRENT_DATE
    WHERE fine_id = ${id} AND paid_on IS NULL
    RETURNING fine_id`;
  if (rows.length === 0) {
    return Response.json({ error: "Fine not found or already paid" }, { status: 404 });
  }
  return Response.json({ message: "Marked as paid" });
}
