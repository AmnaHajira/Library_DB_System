import LogoutButton from "@/app/components/LogoutButton";
import Link from "next/link";
export const dynamic = "force-dynamic";

export default function LibrarianHome() {
  return (
    <main className="p-8 text-gray-900">
      <div className="flex justify-end">
        <LogoutButton />
      </div>
       <Link href="/librarian/circulation" className="inline-block mt-4 text-blue-600 underline">
       Circulation desk
       </Link>
       <Link href="/librarian/fines" className="inline-block mt-4 ml-4 text-blue-600 underline">
      Fines
      </Link>
<Link href="/librarian/members" className="inline-block mt-4 ml-4 text-blue-600 underline">Members</Link>
<Link href="/librarian/reports" className="inline-block mt-4 ml-4 text-blue-600 underline">Reports</Link>
<Link href="/librarian/catalogue" className="inline-block mt-4 ml-4 text-blue-600 underline">
  Manage catalogue
</Link>
      <h1 className="text-2xl font-bold">Librarian dashboard</h1>
    </main>
  );
}
