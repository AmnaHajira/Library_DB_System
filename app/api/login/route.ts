import { sql } from "@/lib/db";
import { createSession } from "@/lib/session";

export async function POST(req: Request) {
  const { username, password } = await req.json();
  if (!username || !password) {
    return Response.json({ error: "Username and password required" }, { status: 400 });
  }

  const rows = await sql`
    SELECT user_id, role, member_id
    FROM app_user
    WHERE username = ${username}
      AND password_hash = crypt(${password}, password_hash)`;

  if (rows.length === 0) {
    return Response.json({ error: "Invalid username or password" }, { status: 401 });
  }

  const u = rows[0];
  await createSession({ userId: u.user_id, role: u.role, memberId: u.member_id });
  return Response.json({ role: u.role });
}
