import { NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcrypt";
import prisma from "@/lib/db";

function meetsPasswordRequirements(password) {
    return typeof password === "string" &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /\d/.test(password) &&
        /[^A-Za-z0-9]/.test(password) &&
        password.length >= 8;
}

export async function POST(req) {
    try {
        const { token, password } = await req.json();
        if (typeof token !== "string" || !/^[a-f0-9]{64}$/i.test(token) || !meetsPasswordRequirements(password)) {
            return NextResponse.json({ success: false, code: "invalid_reset_request", message: "The reset link or password is invalid." }, { status: 400 });
        }

        const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
        const resetToken = await prisma.passwordResetToken.findUnique({
            where: { tokenHash },
            include: { user: { select: { id: true, isDisabled: true, isDeleted: true } } }
        });
        const now = new Date();
        if (!resetToken || resetToken.expiresAt <= now || resetToken.user.isDisabled || resetToken.user.isDeleted) {
            return NextResponse.json({ success: false, code: "invalid_reset_token", message: "This password reset link is invalid or has expired." }, { status: 400 });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const reset = await prisma.$transaction(async (transaction) => {
            const consumed = await transaction.passwordResetToken.deleteMany({
                where: { id: resetToken.id, expiresAt: { gt: now } }
            });
            if (consumed.count !== 1) return false;

            await transaction.user.update({ where: { id: resetToken.user.id }, data: { password: hashedPassword } });
            await transaction.passwordResetToken.deleteMany({ where: { userId: resetToken.user.id } });
            await transaction.clientToken.updateMany({
                where: { userId: resetToken.user.id, revokedAt: null },
                data: { revokedAt: now }
            });
            return true;
        });

        if (!reset) {
            return NextResponse.json({ success: false, code: "invalid_reset_token", message: "This password reset link is invalid or has expired." }, { status: 400 });
        }

        return NextResponse.json({ success: true, code: "password_reset" });
    } catch (error) {
        console.error("Password reset failed:", error);
        return NextResponse.json({ success: false, code: "password_reset_failed", message: "Unable to reset the password." }, { status: 500 });
    }
}
