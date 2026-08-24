import { NextResponse } from "next/server";
import { ensureCollections, getUsers } from "@/lib/astra";
import { createSession, hashPassword } from "@/lib/auth";
import { registerSchema } from "@/lib/validation";
import { newId } from "@/lib/utils";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid registration details." }, { status: 400 });
    }

    const { email, password, name } = parsed.data;
    await ensureCollections();

    const users = await getUsers();
    const existing = await users.findOne({ email });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const userId = newId();
    const user = {
      _id: userId,
      email,
      name,
      passwordHash: await hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    await users.insertOne(user);
    await createSession({ userId, email, name });

    return NextResponse.json({ user: { id: userId, email, name } }, { status: 201 });
  } catch (error) {
    console.error("register_error", error);
    return NextResponse.json({ error: "Unable to create account." }, { status: 500 });
  }
}
