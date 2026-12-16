// app/api/auth/google/callback/route.js

import { NextResponse } from "next/server";
import { createSession } from "@/lib/session";
import { authenticationWithGoogle, linkProviderToUser } from "@/lib/auth";
import { buildAccountDisabledPath } from "@/lib/accountDeletion";

import crypto from "crypto";
import { cookies } from "next/headers";
import { getSiteUrl } from "@/lib/getSiteUrl";
import { getOAuthProviderConfig } from "@/lib/oauthProviders";
import { getSession } from "@/lib/session";

function signEmail(email) {
    const hmac = crypto.createHmac("sha256", process.env.AUTH_SECRET);
    hmac.update(email);
    return hmac.digest("hex");
}

export async function GET(req) {
    const config = await getOAuthProviderConfig("google");
    if (!config?.enabled) return NextResponse.redirect(`${await getSiteUrl()}/login?error=provider_disabled`);
    if (!config.clientId || !config.clientSecret) return NextResponse.redirect(`${await getSiteUrl()}/login?error=provider_not_configured`);

    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code");
    const error = searchParams.get("error");
    const state = searchParams.get("state");

    if (error) return NextResponse.redirect(`${await getSiteUrl()}/login?error=oauth_error`);

    if (!code) return NextResponse.redirect(`${await getSiteUrl()}/login?error=no_code`);

    const cookieStore = await cookies();
    const type = cookieStore.get("auth_type")?.value || "login";
    const storedState = cookieStore.get("oauth_state")?.value;

    if (!state || state !== storedState) return NextResponse.redirect(`${await getSiteUrl()}/login?error=invalid_state`);

    const siteUrl = await getSiteUrl();

    try {
        const { google } = await import("googleapis");
        const oauth2Client = new google.auth.OAuth2(
            config.clientId,
            config.clientSecret,
            `${siteUrl}/api/auth/google/callback`
        );

        const { tokens } = await oauth2Client.getToken(code);
        oauth2Client.setCredentials(tokens);

        const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
        const { data: googleUser } = await oauth2.userinfo.get();

        if (type === "link") {
            const session = await getSession();
            const linked = await linkProviderToUser(session?.user?.id, googleUser.email, "google");
            if (!linked.success) return NextResponse.redirect(siteUrl);
            cookieStore.delete("oauth_state");
            cookieStore.delete("auth_type");
            return NextResponse.redirect(siteUrl);
        }

        const response = await authenticationWithGoogle(googleUser.email, type);
        if (!response.success) {
            if (response.code === "account_disabled") return NextResponse.redirect(`${siteUrl}/account-disabled?reason=disabled`);
            if (response.code === "account_deleted") {
                const disabledPath = buildAccountDisabledPath(response.email || googleUser.email);
                if (disabledPath) {
                    return NextResponse.redirect(`${siteUrl}${disabledPath}`);
                }

                return NextResponse.redirect(`${siteUrl}/login?error=account_deleted`);
            }

            if (type === "login") {
                if (response.code === "user_already_exists_link_google") return NextResponse.redirect(`${siteUrl}/link-account/google?email=${encodeURIComponent(googleUser.email)}&signature=${signEmail(googleUser.email)}`);
                else if (response.code === "user_not_found") return NextResponse.redirect(`${siteUrl}/login/google?email=${encodeURIComponent(googleUser.email)}&signature=${signEmail(googleUser.email)}`);
            } else if (type === "signup") {
                if (response.code === "user_already_exists_linked") {
                    const loginResponse = await authenticationWithGoogle(googleUser.email, "login");
                    if (!loginResponse.success) return NextResponse.json(loginResponse, { status: 500 });

                    await createSession({
                        id: loginResponse.user.id,
                        email: loginResponse.user?.email,
                        googleEmail: googleUser.email,
                        provider: loginResponse.user.provider,
                        admin: loginResponse.user.admin
                    }, req);

                    return new NextResponse(JSON.stringify({ success: true, code: "authentication_success" }), { status: 301, headers: { Location: siteUrl || "/" } });
                } else if (response.code === "user_not_found") return NextResponse.redirect(`${siteUrl}/signup/google?email=${encodeURIComponent(googleUser.email)}&signature=${signEmail(googleUser.email)}`);
            }

            return NextResponse.json(response, { status: 500 });
        }

        await createSession({
            id: response.user.id,
            email: response.user?.email,
            googleEmail: googleUser.email,
            provider: response.user.provider,
            admin: response.user.admin
        }, req);

        const finalCookieStore = await cookies();
        finalCookieStore.delete("oauth_state");

        return new NextResponse(JSON.stringify({ success: true, code: "authentication_success" }), { status: 301, headers: { Location: siteUrl || "/" } });
    } catch (error) {
        return NextResponse.redirect(`${await getSiteUrl()}/login?error=oauth_callback_failed`);
    }
}
