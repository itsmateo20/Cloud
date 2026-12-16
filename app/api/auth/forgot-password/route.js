import { NextResponse } from "next/server";
import crypto from "crypto";
import prisma from "@/lib/db";
import { normalizeEmailAddress, sendPasswordResetEmail } from "@/lib/email";

export async function POST(req) {
    try {
        const { email } = await req.json();
        const normalizedEmail = normalizeEmailAddress(email);
        if (!normalizedEmail) {
            return NextResponse.json({ success: false, code: "invalid_email", message: "Enter a valid email address." }, { status: 400 });
        }

        const user = await prisma.user.findFirst({
            where: {
                email: normalizedEmail,
                provider: { contains: "credentials" },
                isDisabled: false,
                isDeleted: false
            },
            select: { id: true, email: true }
        });

        if (user) {
            const token = crypto.randomBytes(32).toString("hex");
            const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
            const now = new Date();
            const expiresAt = new Date(now.getTime() + 60 * 60 * 1000);
            await prisma.passwordResetToken.deleteMany({ where: { userId: user.id, expiresAt: { lte: now } } });
            await prisma.passwordResetToken.create({ data: { userId: user.id, tokenHash, expiresAt } });

            try {
                await sendPasswordResetEmail(user.email, token);
            } catch (error) {
                console.error("Password reset email delivery failed:", error);
            }
        }

        return NextResponse.json({
            success: true,
            code: "password_reset_requested",
            message: "If an account with that email exists, a password reset link has been sent."
        });
    } catch (error) {
        console.error("Password reset request failed:", error);
        return NextResponse.json({ success: false, code: "password_reset_request_failed", message: "Unable to process the password reset request." }, { status: 500 });
    }
}
