import { sql } from "@/lib/db";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const s = await getSession();
  if (!s || s.role !== "member" || s.memberId === null) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const { loanId } = await req.json();
  const id = Number(loanId);
  if (!Number.isInteger(id)) {
    return Response.json({ error: "Invalid loan" }, { status: 400 });
  }

  const own = await sql`
    SELECT 1 FROM loan
    WHERE loan_id = ${id} AND member_id = ${s.memberId} AND return_date IS NULL`;
  if (own.length === 0) {
    return Response.json({ error: "Loan not found" }, { status: 404 });
  }

  try {
    const rows = await sql`SELECT to_char(renew_loan(${id}), 'YYYY-MM-DD') AS due`;
    return Response.json({ message: `Renewed. New due date: ${rows[0].due}` });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
