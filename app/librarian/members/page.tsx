import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { sql } from "@/lib/db";
import RegisterMemberForm from "@/app/components/RegisterMemberForm";

export const dynamic = "force-dynamic";

export default async function Members() {
  const s = await getSession();
  if (!s || s.role !== "librarian") redirect("/login");

  const categories = await sql`
    SELECT category_name, member_type FROM member_category ORDER BY category_id`;
  const members = await sql`
    SELECT erp_id, full_name, category_name, books_out, max_books, status, on_hold
    FROM v_member_status ORDER BY member_id DESC`;

  const th = "p-3 text-left font-semibold";
  return (
    <main className="min-h-screen bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-900 p-6 sm:p-10 text-amber-950">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Top bar: title on the left, back button on the right */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-3xl font-bold sm:text-4xl">Members</h1>
          <Link
            href="/librarian"
            className="rounded-lg bg-amber-950 px-5 py-2.5 font-semibold text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
          >
            ← Back to dashboard
          </Link>
        </header>

        {/* Register a new member */}
        <section className="rounded-xl bg-white p-5 shadow-md sm:p-6">
          <h2 className="mb-4 text-xl font-semibold">Register a new member</h2>
          <RegisterMemberForm
            categories={categories.map((c) => ({
              category_name: c.category_name as string,
              member_type: c.member_type as string,
            }))}
          />
        </section>

        {/* Members table */}
        <section className="rounded-xl bg-white p-5 shadow-md sm:p-6">
          <h2 className="mb-4 text-xl font-semibold">All members</h2>

          {members.length === 0 ? (
            <p className="text-amber-900">
              No members yet. Register the first one above.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-amber-200">
              <table className="w-full text-sm">
                <thead className="bg-amber-950 text-white">
                  <tr>
                    <th className={th}>ERP ID</th>
                    <th className={th}>Name</th>
                    <th className={th}>Category</th>
                    <th className={th}>Books out</th>
                    <th className={th}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr
                      key={m.erp_id}
                      className="border-t border-amber-100 odd:bg-white even:bg-amber-50"
                    >
                      <td className="p-3">{m.erp_id}</td>
                      <td className="p-3">{m.full_name}</td>
                      <td className="p-3">{m.category_name}</td>
                      <td className="p-3">
                        {m.books_out} / {m.max_books}
                      </td>
                      <td
                        className={`p-3 ${
                          m.on_hold ? "font-semibold text-red-700" : ""
                        }`}
                      >
                        {m.on_hold ? "On hold" : m.status}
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
