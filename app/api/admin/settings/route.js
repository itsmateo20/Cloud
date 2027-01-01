import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getSession } from "@/lib/session";
import { ensureAdminSession } from "@/lib/adminAuth";

const validDefaultLanguages = ["en_UK", "pl_PL"];

function publicSettings(settings) {
    return {
        ...settings,
        googleClientSecret: undefined,
        githubClientSecret: undefined,
        discordClientSecret: undefined,
        smtpPassword: undefined,
        googleClientSecretConfigured: Boolean(settings.googleClientSecret),
        githubClientSecretConfigured: Boolean(settings.githubClientSecret),
        discordClientSecretConfigured: Boolean(settings.discordClientSecret),
        smtpPasswordConfigured: Boolean(settings.smtpPassword)
    };
}

export async function GET() {
    const check = await ensureAdminSession(await getSession());
    if (!check.success) return NextResponse.json(check.response, { status: check.status });
    const settings = await prisma.appSettings.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
    return NextResponse.json({ success: true, settings: publicSettings(settings) });
}

export async function POST(req) {
    const check = await ensureAdminSession(await getSession());
    if (!check.success) return NextResponse.json(check.response, { status: check.status });
    const body = await req.json();
    if (body.smtpPort !== undefined && body.smtpPort !== null && body.smtpPort !== "" &&
        (!Number.isInteger(Number(body.smtpPort)) || Number(body.smtpPort) < 1 || Number(body.smtpPort) > 65535)) {
        return NextResponse.json({ success: false, code: "invalid_smtp_port", message: "SMTP port must be between 1 and 65535." }, { status: 400 });
    }
    if (body.defaultLanguage !== undefined && !validDefaultLanguages.includes(body.defaultLanguage)) {
        return NextResponse.json({ success: false, code: "invalid_default_language", message: "Default language must be en_UK or pl_PL." }, { status: 400 });
    }
    if (body.autoUpdateEnabled !== undefined && typeof body.autoUpdateEnabled !== "boolean") {
        return NextResponse.json({ success: false, code: "invalid_auto_update_enabled", message: "Automatic update enabled must be a boolean." }, { status: 400 });
    }
    const updateIntervalInput = body.autoUpdateIntervalDays;
    const updateIntervalDays = Number(updateIntervalInput);
    if (updateIntervalInput !== undefined &&
        (!(typeof updateIntervalInput === "number" || (typeof updateIntervalInput === "string" && updateIntervalInput.trim())) ||
            !Number.isInteger(updateIntervalDays) || updateIntervalDays < 1 || updateIntervalDays > 365)) {
        return NextResponse.json({ success: false, code: "invalid_auto_update_interval", message: "Automatic update interval must be between 1 and 365 days." }, { status: 400 });
    }

    const settings = await prisma.appSettings.upsert({
        where: { id: 1 },
        update: {
            ...(body.defaultLanguage !== undefined ? { defaultLanguage: body.defaultLanguage } : {}),
            ...(typeof body.autoUpdateEnabled === "boolean" ? { autoUpdateEnabled: body.autoUpdateEnabled } : {}),
            ...(body.autoUpdateIntervalDays !== undefined ? { autoUpdateIntervalDays: updateIntervalDays } : {}),
            ...(typeof body.signupEnabled === "boolean" ? { signupEnabled: body.signupEnabled } : {}),
            ...(typeof body.googleAuthEnabled === "boolean" ? { googleAuthEnabled: body.googleAuthEnabled } : {}),
            ...(typeof body.githubAuthEnabled === "boolean" ? { githubAuthEnabled: body.githubAuthEnabled } : {}),
            ...(typeof body.discordAuthEnabled === "boolean" ? { discordAuthEnabled: body.discordAuthEnabled } : {}),
            ...(typeof body.googleClientId === "string" ? { googleClientId: body.googleClientId.trim() || null } : {}),
            ...(typeof body.githubClientId === "string" ? { githubClientId: body.githubClientId.trim() || null } : {}),
            ...(typeof body.discordClientId === "string" ? { discordClientId: body.discordClientId.trim() || null } : {}),
            ...(typeof body.googleClientSecret === "string" && body.googleClientSecret.trim() ? { googleClientSecret: body.googleClientSecret.trim() } : {}),
            ...(typeof body.githubClientSecret === "string" && body.githubClientSecret.trim() ? { githubClientSecret: body.githubClientSecret.trim() } : {}),
            ...(typeof body.discordClientSecret === "string" && body.discordClientSecret.trim() ? { discordClientSecret: body.discordClientSecret.trim() } : {}),
            ...(typeof body.smtpHost === "string" ? { smtpHost: body.smtpHost.trim() || null } : {}),
            ...(body.smtpPort !== undefined ? { smtpPort: body.smtpPort === null || body.smtpPort === "" ? null : Number(body.smtpPort) } : {}),
            ...(typeof body.smtpSecure === "boolean" ? { smtpSecure: body.smtpSecure } : {}),
            ...(typeof body.smtpUser === "string" ? { smtpUser: body.smtpUser.trim() || null } : {}),
            ...(typeof body.smtpPassword === "string" && body.smtpPassword.trim() ? { smtpPassword: body.smtpPassword.trim() } : {}),
            ...(typeof body.smtpFrom === "string" ? { smtpFrom: body.smtpFrom.trim() || null } : {})
        },
        create: {
            id: 1,
            defaultLanguage: body.defaultLanguage || "en_UK",
            autoUpdateEnabled: body.autoUpdateEnabled !== false,
            autoUpdateIntervalDays: body.autoUpdateIntervalDays === undefined ? 1 : updateIntervalDays,
            signupEnabled: body.signupEnabled !== false,
            googleAuthEnabled: body.googleAuthEnabled !== false,
            githubAuthEnabled: body.githubAuthEnabled !== false,
            discordAuthEnabled: body.discordAuthEnabled !== false,
            googleClientId: typeof body.googleClientId === "string" ? body.googleClientId.trim() || null : null,
            googleClientSecret: typeof body.googleClientSecret === "string" ? body.googleClientSecret.trim() || null : null,
            githubClientId: typeof body.githubClientId === "string" ? body.githubClientId.trim() || null : null,
            githubClientSecret: typeof body.githubClientSecret === "string" ? body.githubClientSecret.trim() || null : null,
            discordClientId: typeof body.discordClientId === "string" ? body.discordClientId.trim() || null : null,
            discordClientSecret: typeof body.discordClientSecret === "string" ? body.discordClientSecret.trim() || null : null,
            smtpHost: typeof body.smtpHost === "string" ? body.smtpHost.trim() || null : null,
            smtpPort: body.smtpPort === undefined || body.smtpPort === null || body.smtpPort === "" ? null : Number(body.smtpPort),
            smtpSecure: body.smtpSecure === true,
            smtpUser: typeof body.smtpUser === "string" ? body.smtpUser.trim() || null : null,
            smtpPassword: typeof body.smtpPassword === "string" ? body.smtpPassword.trim() || null : null,
            smtpFrom: typeof body.smtpFrom === "string" ? body.smtpFrom.trim() || null : null
        }
    });
    return NextResponse.json({ success: true, settings: publicSettings(settings) });
}