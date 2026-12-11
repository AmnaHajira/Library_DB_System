import LogoutButton from "@/app/components/LogoutButton";
import Link from "next/link";

export const dynamic = "force-dynamic";

const actions = [
  {
    href: "/librarian/circulation",
    label: "Circulation desk",
    hint: "Issue and return books",
  },
  {
    href: "/librarian/fines",
    label: "Fines",
    hint: "Review and collect fines",
  },
  {
    href: "/librarian/members",
    label: "Members",
    hint: "View and manage members",
  },
  {
    href: "/librarian/reports",
    label: "Reports",
    hint: "See library activity",
  },
  {
    href: "/librarian/catalogue",
    label: "Manage catalogue",
    hint: "Add and edit books",
  },
];

export default function LibrarianHome() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-yellow-300 via-amber-400 to-amber-900 p-6 sm:p-10 text-amber-950">
      {/* Top bar: title on the left, logout on the right */}
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold sm:text-4xl">Librarian dashboard</h1>
        <LogoutButton />
      </header>

      {/* Action buttons */}
      <nav
        aria-label="Librarian actions"
        className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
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
    </main>
  );
}

