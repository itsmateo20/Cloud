// app/api/admin/users/route.js

import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getSession } from "@/lib/session";
import { ensureAdminSession, getFirstAdminId } from "@/lib/adminAuth";
import bcrypt from "bcrypt";
import { initializeUserFolder } from "@/lib/folderAuth";
import { normalizeEmailAddress } from "@/lib/email";
import { meetsPasswordRequirements } from "@/lib/passwordValidation";

export async function GET() {
    try {
        const session = await getSession();
        const adminCheck = await ensureAdminSession(session);
        if (!adminCheck.success) {
            return NextResponse.json(adminCheck.response, { status: adminCheck.status });
        }

        const users = await prisma.user.findMany({
            orderBy: { createdAt: "asc" },
            select: {
                id: true,
                email: true,
                googleEmail: true,
                githubEmail: true,
                discordEmail: true,
                provider: true,
                admin: true,
                isDisabled: true,
                createdAt: true,
                updatedAt: true,
                settings: true,
                passkeys: {
                    orderBy: { createdAt: "desc" },
                    select: {
                        id: true,
                        name: true,
                        deviceType: true,
                        backedUp: true,
                        createdAt: true,
                    },
                },
            },
        });

        const firstAdminId = await getFirstAdminId();
        return NextResponse.json({
            success: true,
            users: users.map((entry) => ({ ...entry, isFirstAdmin: entry.id === firstAdminId }))
        });
    } catch (error) {
        return NextResponse.json({ success: false, code: "admin_users_failed", message: "Failed to load users" }, { status: 500 });
    }
}

export async function POST(req) {
    const check = await ensureAdminSession(await getSession());
    if (!check.success) return NextResponse.json(check.response, { status: check.status });
    try {
        const body = await req.json();
        const email = normalizeEmailAddress(body.email);
        const password = String(body.password || "");
        if (!email) return NextResponse.json({ success: false, message: "Valid email is required" }, { status: 400 });
        if (!meetsPasswordRequirements(password)) {
            return NextResponse.json({ success: false, code: "password_requirements_false", message: "Password does not meet requirements" }, { status: 400 });
        }
        const exists = await prisma.user.findFirst({ where: { OR: [{ email }, { googleEmail: email }] } });
        if (exists) return NextResponse.json({ success: false, message: "A user with that email already exists" }, { status: 409 });
        const user = await prisma.user.create({ data: { email, password: await bcrypt.hash(password, 10), provider: "credentials", settings: { create: {} } } });
        await initializeUserFolder(user.id);
        return NextResponse.json({ success: true, user: { id: user.id, email: user.email } }, { status: 201 });
    } catch {
        return NextResponse.json({ success: false, message: "Failed to create user" }, { status: 500 });
    }
}
