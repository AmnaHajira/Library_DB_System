import { sql } from "@/lib/db";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const s = await getSession();
  if (!s || s.role !== "librarian") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const { accessionNo, kind } = await req.json();
  if (!accessionNo || !["Lost", "Damaged"].includes(kind)) {
    return Response.json({ error: "Accession number and kind (Lost/Damaged) required" }, { status: 400 });
  }
  try {
    const rows = await sql`
      SELECT report_lost_or_damaged(l.loan_id, ${kind}) AS fine
      FROM loan l JOIN book b ON b.book_id = l.book_id
      WHERE b.accession_no = ${accessionNo} AND l.return_date IS NULL`;
    if (rows.length === 0) {
      return Response.json({ error: "No open loan for that book" }, { status: 404 });
    }
    return Response.json({ message: `Marked ${kind}. Fine: Rs. ${Number(rows[0].fine)}` });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
