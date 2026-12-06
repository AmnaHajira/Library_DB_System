import { sql } from "@/lib/db";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const s = await getSession();
  if (!s || s.role !== "librarian") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const { accessionNo } = await req.json();
  if (!accessionNo) {
    return Response.json({ error: "Accession number required" }, { status: 400 });
  }
  try {
    const rows = await sql`
      SELECT return_book(l.loan_id) AS fine
      FROM loan l JOIN book b ON b.book_id = l.book_id
      WHERE b.accession_no = ${accessionNo} AND l.return_date IS NULL`;
    if (rows.length === 0) {
      return Response.json({ error: "No open loan for that book" }, { status: 404 });
    }
    const fine = Number(rows[0].fine);
    return Response.json({
      message: fine > 0 ? `Returned late. Fine: Rs. ${fine}` : "Returned on time. No fine.",
    });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
