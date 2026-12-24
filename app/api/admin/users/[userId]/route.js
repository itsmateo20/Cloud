import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getSession } from "@/lib/session";
import { ensureAdminSession, getFirstAdminId, parseUserId } from "@/lib/adminAuth";
import fs from "fs/promises";
import { getUserUploadPath } from "@/lib/paths";
import { sendAccountDisabledEmail, sendAccountEnabledEmail, sendAccountRemovedEmail } from "@/lib/email";

async function authorize() {
    return ensureAdminSession(await getSession());
}

export async function PATCH(req, context) {
    const check = await authorize();
    if (!check.success) return NextResponse.json(check.response, { status: check.status });
    const userId = parseUserId((await context.params)?.userId);
    const body = await req.json();
    if (!userId) return NextResponse.json({ success: false, message: "Invalid user" }, { status: 400 });
    if (userId === await getFirstAdminId() && (
        (body.admin !== undefined && !Boolean(body.admin))
        || (body.isDisabled !== undefined && Boolean(body.isDisabled))
    )) {
        return NextResponse.json({ success: false, code: "first_admin_protected", message: "First administrator account is protected" }, { status: 403 });
    }
    const previousUser = body.isDisabled !== undefined
        ? await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true, googleEmail: true, isDisabled: true } })
        : null;
    const user = await prisma.user.update({ where: { id: userId }, data: { ...(body.admin !== undefined ? { admin: Boolean(body.admin) } : {}), ...(body.isDisabled !== undefined ? { isDisabled: Boolean(body.isDisabled) } : {}) } });
    let emailSent;
    if (previousUser && previousUser.isDisabled !== Boolean(body.isDisabled)) {
        emailSent = false;
        try {
            if (user.isDisabled) {
                await sendAccountDisabledEmail(previousUser.email || previousUser.googleEmail);
            } else {
                await sendAccountEnabledEmail(previousUser.email || previousUser.googleEmail);
            }
            emailSent = true;
        } catch (error) {
            console.error(`Account ${user.isDisabled ? "disabled" : "enabled"} notification email delivery failed:`, error);
        }
    }
    return NextResponse.json({ success: true, user: { id: user.id, admin: user.admin, isDisabled: user.isDisabled }, ...(emailSent !== undefined ? { emailSent } : {}) });
}

export async function DELETE(_req, context) {
    const session = await getSession();
    const check = await ensureAdminSession(session);
    if (!check.success) return NextResponse.json(check.response, { status: check.status });
    const userId = parseUserId((await context.params)?.userId);
    if (!userId || userId === session.user.id) return NextResponse.json({ success: false, message: "Cannot remove this account" }, { status: 400 });
    if (userId === await getFirstAdminId()) {
        return NextResponse.json({ success: false, code: "first_admin_protected", message: "First administrator account is protected" }, { status: 403 });
    }
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, googleEmail: true, settings: { select: { language: true } } }
    });
    await prisma.user.delete({ where: { id: userId } });
    await fs.rm(getUserUploadPath(userId), { recursive: true, force: true });
    let emailSent = false;
    try {
        await sendAccountRemovedEmail(user?.email || user?.googleEmail, user?.settings?.language);
        emailSent = true;
    } catch (error) {
        console.error("Account removed notification email delivery failed:", error);
    }
    return NextResponse.json({ success: true, emailSent });
}