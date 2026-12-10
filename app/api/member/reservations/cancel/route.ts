import { sql } from "@/lib/db";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const s = await getSession();
  if (!s || s.role !== "member" || s.memberId === null) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const { reservationId } = await req.json();
  const id = Number(reservationId);
  if (!Number.isInteger(id)) {
    return Response.json({ error: "Invalid reservation" }, { status: 400 });
  }
  const rows = await sql`
    UPDATE reservation SET status = 'Cancelled'
    WHERE reservation_id = ${id} AND member_id = ${s.memberId} AND status = 'Pending'
    RETURNING reservation_id`;
  if (rows.length === 0) {
    return Response.json({ error: "Reservation not found" }, { status: 404 });
  }
  return Response.json({ message: "Reservation cancelled" });
}
