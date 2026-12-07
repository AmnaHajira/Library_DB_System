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

  const th = "p-2 text-left";
  return (
    <main className="max-w-5xl mx-auto p-8 space-y-6 text-gray-900">
      <Link href="/librarian" className="text-sm underline text-gray-600">← Back</Link>
      <h1 className="text-2xl font-bold">Members</h1>
      <RegisterMemberForm
        categories={categories.map((c) => ({
          category_name: c.category_name as string,
          member_type: c.member_type as string,
        }))}
      />
      <table className="w-full text-sm border">
        <thead className="bg-gray-100">
          <tr><th className={th}>ERP ID</th><th className={th}>Name</th><th className={th}>Category</th>
              <th className={th}>Books out</th><th className={th}>Status</th></tr>
        </thead>
        <tbody>
          {members.map((m) => (
            <tr key={m.erp_id} className="border-t">
              <td className="p-2">{m.erp_id}</td>
              <td className="p-2">{m.full_name}</td>
              <td className="p-2">{m.category_name}</td>
              <td className="p-2">{m.books_out} / {m.max_books}</td>
              <td className={`p-2 ${m.on_hold ? "text-red-600 font-medium" : ""}`}>
                {m.on_hold ? "On hold" : m.status}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
