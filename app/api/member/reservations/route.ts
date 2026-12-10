import { sql } from "@/lib/db";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const s = await getSession();
  if (!s || s.role !== "member" || s.memberId === null) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }
  const { bibId } = await req.json();
  const id = Number(bibId);
  if (!Number.isInteger(id)) {
    return Response.json({ error: "Invalid title" }, { status: 400 });
  }
  try {
    await sql`SELECT reserve_title(${s.memberId}, ${id})`;
    return Response.json({ message: "Reserved. It is held for you for 7 days." });
  } catch (e) {
    if ((e as { code?: string }).code === "23505") {
      return Response.json({ error: "You already have a pending reservation for this title" }, { status: 400 });
    }
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
