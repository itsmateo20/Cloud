import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { ensureAdminSession, parseUserId } from "@/lib/adminAuth";
import { unlinkProviderFromUser } from "@/lib/auth";

const providers = ["google", "github", "discord"];

export async function DELETE(req, context) {
    const check = await ensureAdminSession(await getSession());
    if (!check.success) return NextResponse.json(check.response, { status: check.status });

    const userId = parseUserId((await context.params)?.userId);
    if (!userId) return NextResponse.json({ success: false, code: "invalid_user_id", message: "Invalid user id" }, { status: 400 });

    let provider;
    try {
        ({ provider } = await req.json());
    } catch {
        return NextResponse.json({ success: false, code: "invalid_provider", message: "Invalid provider" }, { status: 400 });
    }
    if (!providers.includes(provider)) {
        return NextResponse.json({ success: false, code: "invalid_provider", message: "Invalid provider" }, { status: 400 });
    }

    const response = await unlinkProviderFromUser(userId, provider);
    if (!response.success) {
        const status = response.code === "user_not_found" ? 404 : 400;
        return NextResponse.json(response, { status });
    }

    return NextResponse.json({
        success: true,
        user: {
            provider: response.user.provider,
            googleEmail: response.user.googleEmail,
            githubEmail: response.user.githubEmail,
            discordEmail: response.user.discordEmail,
        }
    });
}
