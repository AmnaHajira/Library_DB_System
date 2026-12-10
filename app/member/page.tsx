import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { sql } from "@/lib/db";
import LogoutButton from "@/app/components/LogoutButton";
import Link from "next/link";
export const dynamic = "force-dynamic";

export default async function MemberHome() {
  const session = await getSession();
  if (!session || session.memberId === null) redirect("/login");

  const rows = await sql`
    SELECT full_name, category_name, books_out, max_books, on_hold
    FROM v_member_status WHERE member_id = ${session.memberId}`;
  const m = rows[0];

  return (
    <main className="p-8 space-y-2 text-gray-900">
      <div className="flex justify-end">
        <LogoutButton />
      </div>
      <h1 className="text-2xl font-bold">Welcome, {m?.full_name}</h1>
      <Link href="/member/catalogue" className="inline-block mt-4 text-blue-600 underline">
       Search the catalogue
      </Link>
       <Link href="/member/loans" className="inline-block mt-4 ml-4 text-blue-600 underline">
        My loans and fines
       </Link>
       <Link href="/member/reservations" className="inline-block mt-4 ml-4 text-blue-600 underline">
  My reservations
</Link>
      <p>{m?.category_name}: {m?.books_out} of {m?.max_books} books out</p>
      {m?.on_hold && (
        <p className="text-red-600">Your borrowing is on hold: please return overdue books.</p>
      )}
    </main>
  );
}
