import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { sql } from "@/lib/db";
import ActionButton from "@/app/components/ActionButton";

export const dynamic = "force-dynamic";

export default async function MyReservations() {
  const s = await getSession();
  if (!s || s.memberId === null) redirect("/login");

  await sql`SELECT expire_reservations()`;

  const rows = await sql`
    SELECT r.reservation_id, r.bib_id, bb.title, r.status,
           to_char(r.reserved_on, 'YYYY-MM-DD') AS reserved_on,
           to_char(r.expires_on, 'YYYY-MM-DD') AS expires_on,
           (SELECT COUNT(*) FROM book b WHERE b.bib_id = r.bib_id AND b.status = 'Available') AS available
    FROM reservation r JOIN bib bb ON bb.bib_id = r.bib_id
    WHERE r.member_id = ${s.memberId}
    ORDER BY (r.status = 'Pending') DESC, r.reservation_id DESC`;

  const th = "p-2 text-left";
  return (
    <main className="max-w-4xl mx-auto p-8 space-y-6 text-gray-900">
      <Link href="/member" className="text-sm underline text-gray-600">← Back</Link>
      <h1 className="text-2xl font-bold">My Reservations</h1>
      {rows.length === 0 ? (
        <p className="text-gray-600">You have no reservations.</p>
      ) : (
        <table className="w-full text-sm border">
          <thead className="bg-gray-100">
            <tr><th className={th}>Title</th><th className={th}>Reserved</th>
                <th className={th}>Expires</th><th className={th}>Status</th><th className={th}></th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.reservation_id} className="border-t">
                <td className="p-2">
                  <Link href={`/member/catalogue/${r.bib_id}`} className="underline">{r.title}</Link>
                </td>
                <td className="p-2">{r.reserved_on}</td>
                <td className="p-2">{r.expires_on}</td>
                <td className="p-2">
                  {r.status}
                  {r.status === "Pending" && Number(r.available) > 0 && (
                    <span className="text-green-700"> (a copy is available, see the desk)</span>
                  )}
                </td>
                <td className="p-2">
                  {r.status === "Pending" && (
                    <ActionButton url="/api/member/reservations/cancel"
                                  body={{ reservationId: r.reservation_id }}
                                  label="Cancel" className="bg-gray-600" />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
