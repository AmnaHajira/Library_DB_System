import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Reports() {
  const s = await getSession();
  if (!s || s.role !== "librarian") redirect("/login");

  const overdue = await sql`
    SELECT loan_id, full_name, erp_id, title, accession_no,
           to_char(due_date, 'YYYY-MM-DD') AS due, days_overdue, fine_so_far
    FROM v_overdue_loans ORDER BY days_overdue DESC`;

  const onHold = await sql`
    SELECT erp_id, full_name, category_name, books_out
    FROM v_member_status WHERE on_hold ORDER BY full_name`;

  const unpaid = await sql`
    SELECT erp_id, full_name, COUNT(*) AS fines, SUM(amount) AS total
    FROM v_fine_detail WHERE paid_status = 'Unpaid'
    GROUP BY member_id, erp_id, full_name ORDER BY total DESC`;

  await sql`SELECT expire_reservations()`;
  const reservations = await sql`
    SELECT r.reservation_id, m.erp_id, m.full_name, bb.title,
           to_char(r.reserved_on, 'YYYY-MM-DD') AS reserved_on,
           to_char(r.expires_on, 'YYYY-MM-DD') AS expires_on,
           (SELECT COUNT(*) FROM book b WHERE b.bib_id = r.bib_id AND b.status = 'Available') AS available
    FROM reservation r
    JOIN library_member m ON m.member_id = r.member_id
    JOIN bib bb ON bb.bib_id = r.bib_id
    WHERE r.status = 'Pending'
    ORDER BY r.reserved_on`;

  const popular = await sql`
    SELECT bb.title, COUNT(*) AS times_borrowed
    FROM loan l
    JOIN book b ON b.book_id = l.book_id
    JOIN bib bb ON bb.bib_id = b.bib_id
    GROUP BY bb.bib_id, bb.title
    ORDER BY times_borrowed DESC, bb.title LIMIT 10`;

  const th = "p-3 text-left font-semibold";
  const row = "border-t border-amber-100 odd:bg-white even:bg-amber-50";

  // White card with a heading; shows the empty message when there is no data
  const Section = ({
    title,
    isEmpty,
    emptyText,
    children,
  }: {
    title: string;
    isEmpty: boolean;
    emptyText: string;
    children: React.ReactNode;
  }) => (
    <section className="rounded-xl bg-white p-5 shadow-md sm:p-6">
      <h2 className="mb-4 text-xl font-semibold">{title}</h2>
      {isEmpty ? (
        <p className="text-amber-900">{emptyText}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-amber-200">
          {children}
        </div>
      )}
    </section>
  );

  return (
    <main className="min-h-screen bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-900 p-6 sm:p-10 text-amber-950">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Top bar: title on the left, back button on the right */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold sm:text-4xl">Reports</h1>
          <Link
            href="/librarian"
            className="rounded-lg bg-amber-950 px-5 py-2.5 font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
          >
            ← Back to dashboard
          </Link>
        </header>

        <Section
          title="Overdue books"
          isEmpty={overdue.length === 0}
          emptyText="No overdue books."
        >
          <table className="w-full text-sm">
            <thead className="bg-amber-950 text-white">
              <tr>
                <th className={th}>Member</th>
                <th className={th}>Book</th>
                <th className={th}>Accession</th>
                <th className={th}>Due</th>
                <th className={th}>Days overdue</th>
                <th className={th}>Fine so far</th>
              </tr>
            </thead>
            <tbody>
              {overdue.map((o) => (
                <tr key={o.loan_id} className={row}>
                  <td className="p-3">
                    {o.full_name} ({o.erp_id})
                  </td>
                  <td className="p-3">{o.title}</td>
                  <td className="p-3">{o.accession_no}</td>
                  <td className="p-3">{o.due}</td>
                  <td className="p-3 font-semibold text-red-700">
                    {o.days_overdue}
                  </td>
                  <td className="p-3">Rs. {Number(o.fine_so_far)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section
          title="Members on hold"
          isEmpty={onHold.length === 0}
          emptyText="No members are on hold."
        >
          <table className="w-full text-sm">
            <thead className="bg-amber-950 text-white">
              <tr>
                <th className={th}>ERP ID</th>
                <th className={th}>Name</th>
                <th className={th}>Category</th>
                <th className={th}>Books out</th>
              </tr>
            </thead>
            <tbody>
              {onHold.map((m) => (
                <tr key={m.erp_id} className={row}>
                  <td className="p-3">{m.erp_id}</td>
                  <td className="p-3">{m.full_name}</td>
                  <td className="p-3">{m.category_name}</td>
                  <td className="p-3">{m.books_out}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section
          title="Members with unpaid fines"
          isEmpty={unpaid.length === 0}
          emptyText="No unpaid fines."
        >
          <table className="w-full text-sm">
            <thead className="bg-amber-950 text-white">
              <tr>
                <th className={th}>ERP ID</th>
                <th className={th}>Name</th>
                <th className={th}>Fines</th>
                <th className={th}>Total</th>
              </tr>
            </thead>
            <tbody>
              {unpaid.map((u) => (
                <tr key={u.erp_id} className={row}>
                  <td className="p-3">{u.erp_id}</td>
                  <td className="p-3">{u.full_name}</td>
                  <td className="p-3">{u.fines}</td>
                  <td className="p-3">Rs. {Number(u.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section
          title="Most borrowed titles"
          isEmpty={popular.length === 0}
          emptyText="No loans recorded yet."
        >
          <table className="w-full text-sm">
            <thead className="bg-amber-950 text-white">
              <tr>
                <th className={th}>Title</th>
                <th className={th}>Times borrowed</th>
              </tr>
            </thead>
            <tbody>
              {popular.map((p) => (
                <tr key={p.title} className={row}>
                  <td className="p-3">{p.title}</td>
                  <td className="p-3">{p.times_borrowed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section
          title="Pending reservations"
          isEmpty={reservations.length === 0}
          emptyText="No pending reservations."
        >
          <table className="w-full text-sm">
            <thead className="bg-amber-950 text-white">
              <tr>
                <th className={th}>Member</th>
                <th className={th}>Title</th>
                <th className={th}>Reserved</th>
                <th className={th}>Expires</th>
                <th className={th}>Copy available?</th>
              </tr>
            </thead>
            <tbody>
              {reservations.map((r) => (
                <tr key={r.reservation_id} className={row}>
                  <td className="p-3">
                    {r.full_name} ({r.erp_id})
                  </td>
                  <td className="p-3">{r.title}</td>
                  <td className="p-3">{r.reserved_on}</td>
                  <td className="p-3">{r.expires_on}</td>
                  <td className="p-3">
                    {Number(r.available) > 0 ? "Yes, hold it for them" : "No"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      </div>
    </main>
  );
}
