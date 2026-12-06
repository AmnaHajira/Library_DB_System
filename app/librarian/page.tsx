import LogoutButton from "@/app/components/LogoutButton";

export const dynamic = "force-dynamic";

export default function LibrarianHome() {
  return (
    <main className="p-8 text-gray-900">
      <div className="flex justify-end">
        <LogoutButton />
      </div>
      <h1 className="text-2xl font-bold">Librarian dashboard</h1>
    </main>
  );
}
