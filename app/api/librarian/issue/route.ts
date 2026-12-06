import { sql } from "@/lib/db";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const s = await getSession();
  if (!s || s.role !== "librarian") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const { erpId, accessionNo } = await req.json();
  if (!erpId || !accessionNo) {
    return Response.json({ error: "ERP ID and accession number required" }, { status: 400 });
  }
  try {
    const rows = await sql`
      INSERT INTO loan (member_id, book_id)
      SELECT m.member_id, b.book_id
      FROM library_member m, book b
      WHERE m.erp_id = ${erpId} AND b.accession_no = ${accessionNo}
      RETURNING loan_id, to_char(due_date, 'YYYY-MM-DD') AS due`;
    if (rows.length === 0) {
      return Response.json({ error: "Member or book not found" }, { status: 404 });
    }
    return Response.json({ message: `Issued. Due date: ${rows[0].due}` });
  } catch (e) {
    // the trigger's RAISE EXCEPTION text arrives here
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
