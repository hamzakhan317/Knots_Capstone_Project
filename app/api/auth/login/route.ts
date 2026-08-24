import { NextResponse } from "next/server";
import { findUserByEmail, createSession, verifyPassword } from "@/lib/auth";
import { loginSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const parsed = loginSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 400 });
    }

    const { email, password } = parsed.data;
    const user = await findUserByEmail(email);

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const userId = String(user._id);
    await createSession({ userId, email: user.email, name: user.name });

    return NextResponse.json({ user: { id: userId, email: user.email, name: user.name } });
  } catch (error) {
    console.error("login_error", error);
    return NextResponse.json({ error: "Unable to sign in." }, { status: 500 });
  }
}
