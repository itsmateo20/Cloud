import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { ensureAdminSession, parseUserId } from "@/lib/adminAuth";
import prisma from "@/lib/db";

export async function DELETE(req, context) {
    const check = await ensureAdminSession(await getSession());
    if (!check.success) return NextResponse.json(check.response, { status: check.status });

    const userId = parseUserId((await context.params)?.userId);
    if (!userId) return NextResponse.json({ success: false, code: "invalid_user_id", message: "Invalid user id" }, { status: 400 });

    let passkeyId;
    try {
        ({ id: passkeyId } = await req.json());
    } catch {
        return NextResponse.json({ success: false, code: "invalid_passkey_id", message: "Invalid passkey id" }, { status: 400 });
    }
    passkeyId = parseUserId(passkeyId);
    if (!passkeyId) return NextResponse.json({ success: false, code: "invalid_passkey_id", message: "Invalid passkey id" }, { status: 400 });

    const result = await prisma.passkey.deleteMany({ where: { id: passkeyId, userId } });
    if (result.count === 0) {
        return NextResponse.json({ success: false, code: "passkey_not_found", message: "Passkey not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, id: passkeyId });
}
