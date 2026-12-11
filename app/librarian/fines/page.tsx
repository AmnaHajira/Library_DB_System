import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { sql } from "@/lib/db";
import PayFineButton from "@/app/components/PayFineButton";

export const dynamic = "force-dynamic";

export default async function Fines() {
  const s = await getSession();
  if (!s || s.role !== "librarian") redirect("/login");

  const fines = await sql`
    SELECT f.fine_id, f.full_name, f.erp_id, f.reason, f.amount, f.paid_status,
           bb.title, c.member_type,
           to_char(f.issued_on, 'YYYY-MM-DD') AS issued_on,
           to_char(f.paid_on, 'YYYY-MM-DD') AS paid_on
    FROM v_fine_detail f
    JOIN loan l ON l.loan_id = f.loan_id
    JOIN book b ON b.book_id = l.book_id
    JOIN bib bb ON bb.bib_id = b.bib_id
    JOIN library_member m ON m.member_id = f.member_id
    JOIN member_category c ON c.category_id = m.category_id
    ORDER BY (f.paid_on IS NOT NULL), f.fine_id DESC`;

  const unpaidTotal = fines
    .filter((f) => f.paid_status === "Unpaid")
    .reduce((sum, f) => sum + Number(f.amount), 0);

  const th = "p-3 text-left font-semibold";
  return (
    <main className="min-h-screen bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-900 p-6 sm:p-10 text-amber-950">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Top bar: title on the left, back button on the right */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold sm:text-4xl">Fines</h1>
          <Link
            href="/librarian"
            className="rounded-lg bg-amber-950 px-5 py-2.5 font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
          >
            ← Back to dashboard
          </Link>
        </header>

        {/* Total unpaid */}
        <section className="rounded-xl bg-amber-950 p-5 text-white shadow-md sm:p-6">
          <p className="text-sm text-amber-100">Total unpaid</p>
          <p className="text-3xl font-bold">Rs. {unpaidTotal}</p>
        </section>

        {/* Fines table */}
        <section className="rounded-xl bg-white p-5 shadow-md sm:p-6">
          <h2 className="mb-4 text-xl font-semibold">All fines</h2>

          {fines.length === 0 ? (
            <p className="text-amber-900">No fines recorded.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-amber-200">
              <table className="w-full text-sm">
                <thead className="bg-amber-950 text-white">
                  <tr>
                    <th className={th}>Member</th>
                    <th className={th}>Book</th>
                    <th className={th}>Reason</th>
                    <th className={th}>Amount</th>
                    <th className={th}>Recovered from</th>
                    <th className={th}>Date</th>
                    <th className={th}>Status</th>
                    <th className={th}>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {fines.map((f) => (
                    <tr
                      key={f.fine_id}
                      className="border-t border-amber-100 odd:bg-white even:bg-amber-50"
                    >
                      <td className="p-3">
                        {f.full_name} ({f.erp_id})
                      </td>
                      <td className="p-3">{f.title}</td>
                      <td className="p-3">{f.reason}</td>
                      <td className="p-3">Rs. {Number(f.amount)}</td>
                      <td className="p-3">
                        {f.member_type === "Student"
                          ? "Student account"
                          : "Salary"}
                      </td>
                      <td className="p-3">{f.issued_on}</td>
                      <td
                        className={`p-3 font-semibold ${
                          f.paid_status === "Unpaid"
                            ? "text-red-700"
                            : "text-green-800"
                        }`}
                      >
                        {f.paid_status}
                        {f.paid_on ? ` (${f.paid_on})` : ""}
                      </td>
                      <td className="p-3 text-right">
                        {f.paid_status === "Unpaid" && (
                          <PayFineButton fineId={f.fine_id} />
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
