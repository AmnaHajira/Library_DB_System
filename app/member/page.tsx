import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { sql } from "@/lib/db";
import LogoutButton from "@/app/components/LogoutButton";
import Link from "next/link";

export const dynamic = "force-dynamic";

const actions = [
  {
    href: "/member/catalogue",
    label: "Search the catalogue",
    hint: "Find books and reserve them",
  },
  {
    href: "/member/loans",
    label: "My loans and fines",
    hint: "See what you have borrowed and owe",
  },
  {
    href: "/member/reservations",
    label: "My reservations",
    hint: "Check your pending reservations",
  },
];

export default async function MemberHome() {
  const session = await getSession();
  if (!session || session.memberId === null) redirect("/login");

  const rows = await sql`
    SELECT full_name, category_name, books_out, max_books, on_hold
    FROM v_member_status WHERE member_id = ${session.memberId}`;
  const m = rows[0];

  return (
    <main className="min-h-screen bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-900 p-6 sm:p-10 text-amber-950">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Top bar: welcome on the left, logout on the right */}
        <header className="flex items-center justify-between gap-4">
          <h1 className="text-3xl font-bold sm:text-4xl">
            Welcome, {m?.full_name}
          </h1>
          <LogoutButton />
        </header>

        {/* Borrowing status */}
        <section className="rounded-xl bg-white p-5 shadow-md sm:p-6">
          <p className="text-sm text-amber-900">{m?.category_name}</p>
          <p className="mt-1 text-2xl font-bold">
            {m?.books_out} of {m?.max_books} books out
          </p>
        </section>

        {m?.on_hold && (
          <p
            role="alert"
            className="rounded-xl bg-red-700 p-5 font-semibold text-white shadow-md"
          >
            Your borrowing is on hold: please return overdue books.
          </p>
        )}

        {/* Action buttons */}
        <nav
          aria-label="Member actions"
          className="grid grid-cols-1 gap-4 sm:grid-cols-3"
        >
          {actions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="flex flex-col rounded-lg bg-amber-950 px-6 py-5 text-white shadow-md transition-colors hover:bg-black focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
            >
              <span className="text-lg font-semibold">{action.label}</span>
              <span className="mt-1 text-sm text-amber-100">{action.hint}</span>
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
