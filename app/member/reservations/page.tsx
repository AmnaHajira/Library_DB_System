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

  const th = "p-3 text-left font-semibold";
  const row = "border-t border-amber-100 odd:bg-white even:bg-amber-50";
  const tableWrap = "overflow-x-auto rounded-lg border border-amber-200";

  return (
    <main className="min-h-screen bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-900 p-6 sm:p-10 text-amber-950">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Top bar: title on the left, back button on the right */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold sm:text-4xl">My reservations</h1>
          <Link
            href="/member"
            className="rounded-lg bg-amber-950 px-5 py-2.5 font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
          >
            ← Back to home
          </Link>
        </header>

        <section className="rounded-xl bg-white p-5 shadow-md sm:p-6">
          {rows.length === 0 ? (
            <p className="text-amber-900">You have no reservations.</p>
          ) : (
            <div className={tableWrap}>
              <table className="w-full text-sm">
                <thead className="bg-amber-950 text-white">
                  <tr>
                    <th className={th}>Title</th>
                    <th className={th}>Reserved</th>
                    <th className={th}>Expires</th>
                    <th className={th}>Status</th>
                    <th className={th}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.reservation_id} className={row}>
                      <td className="p-3 font-medium">
                        <Link
                          href={`/member/catalogue/${r.bib_id}`}
                          className="underline decoration-amber-700 underline-offset-2 hover:text-amber-700"
                        >
                          {r.title}
                        </Link>
                      </td>
                      <td className="p-3">{r.reserved_on}</td>
                      <td className="p-3">{r.expires_on}</td>
                      <td className="p-3">
                        <span className="font-semibold">{r.status}</span>
                        {r.status === "Pending" && Number(r.available) > 0 && (
                          <span className="mt-1 block rounded-md bg-green-100 px-2 py-1 text-xs font-semibold text-green-800">
                            A copy is available, see the desk
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        {r.status === "Pending" && (
                          <ActionButton
                            url="/api/member/reservations/cancel"
                            body={{ reservationId: r.reservation_id }}
                            label="Cancel"
                            className="bg-amber-950 text-white hover:bg-black"
                          />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
