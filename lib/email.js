// lib/email.js

import nodemailer from "nodemailer";
import path from "path";
import prisma from "@/lib/db";
import { getSiteUrl } from "@/lib/getSiteUrl";
import { withBasePath } from "@/lib/basePath";
import en from "@/i18n/locales/en";
import pl from "@/i18n/locales/pl";

export function normalizeEmailAddress(email) {
    if (typeof email !== "string") return null;

    const normalizedEmail = email.trim();
    if (normalizedEmail.length < 3 || normalizedEmail.length > 254) return null;
    if (normalizedEmail.includes(" ") || normalizedEmail.includes("\t") || normalizedEmail.includes("\r") || normalizedEmail.includes("\n") || normalizedEmail.includes("\0")) return null;

    const atIndex = normalizedEmail.indexOf("@");
    if (atIndex <= 0 || atIndex !== normalizedEmail.lastIndexOf("@") || atIndex === normalizedEmail.length - 1) return null;

    const localPart = normalizedEmail.slice(0, atIndex);
    const domainPart = normalizedEmail.slice(atIndex + 1);
    if (localPart.length > 64 || domainPart.length > 253) return null;
    if (localPart.startsWith(".") || localPart.endsWith(".") || localPart.includes("..")) return null;
    if (domainPart.startsWith(".") || domainPart.endsWith(".") || domainPart.includes("..")) return null;

    const domainLabels = domainPart.split(".");
    if (domainLabels.length < 2) return null;

    for (const label of domainLabels) {
        if (!label || label.length > 63) return null;
        if (label.startsWith("-") || label.endsWith("-")) return null;
    }

    return normalizedEmail;
}

async function resolveEmailLanguage(email, language) {
    if (language) return String(language).toLowerCase().startsWith("pl") ? "pl" : "en";

    const user = typeof email === "string" && email.trim()
        ? await prisma.user.findFirst({
            where: {
                OR: [
                    { email },
                    { googleEmail: email },
                    { githubEmail: email },
                    { discordEmail: email }
                ]
            },
            select: { settings: { select: { language: true } } }
        })
        : null;
    const configuredLanguage = user?.settings?.language
        || (await prisma.appSettings.findUnique({ where: { id: 1 }, select: { defaultLanguage: true } }))?.defaultLanguage
        || "en_UK";
    return String(configuredLanguage).toLowerCase().startsWith("pl") ? "pl" : "en";
}

function interpolate(value, replacements) {
    if (Array.isArray(value)) return value.map((entry) => interpolate(entry, replacements));
    if (typeof value !== "string") return value;
    return Object.entries(replacements).reduce(
        (result, [key, replacement]) => result.replaceAll(`{${key}}`, String(replacement)),
        value
    );
}

async function sendLocalizedEmail(email, templateKey, language, replacements = {}, options = {}) {
    const resolvedLanguage = await resolveEmailLanguage(email, language);
    const template = (resolvedLanguage === "pl" ? pl : en).emailTemplates[templateKey];
    let content;

    if (templateKey === "accountDeletionScheduled") {
        const { paragraphsWithCancel, paragraphsWithoutCancel, textWithCancel, textWithoutCancel, ...base } = template;
        content = options.cancelUrl
            ? { ...base, paragraphs: paragraphsWithCancel, text: textWithCancel }
            : { ...base, paragraphs: paragraphsWithoutCancel, text: textWithoutCancel, buttonLabel: undefined, linkPrompt: undefined };
    } else {
        content = template;
    }

    const localizedContent = Object.fromEntries(
        Object.entries(content).map(([key, value]) => [key, interpolate(value, replacements)])
    );
    await sendStyledEmail({
        email,
        ...localizedContent,
        languageTag: resolvedLanguage === "pl" ? "pl-PL" : "en-GB",
        actionUrl: options.actionUrl
    });
}

async function sendStyledEmail({ email, subject, title, paragraphs, note, text, buttonLabel, actionUrl, linkPrompt, languageTag }) {
    if (typeof email !== "string" || !email.trim()) {
        throw new Error("Recipient email is not available");
    }
    const settings = await prisma.appSettings.findUnique({ where: { id: 1 } });
    if (!settings?.smtpHost || !settings.smtpPort || !settings.smtpFrom) {
        throw new Error("Email delivery is not configured");
    }
    const colors = { page: "#ffffff", text: "#181818", muted: "#606060", border: "#CFCFCF", button: "#F2F2F2" };
    const escapeHtml = (value) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

    const transport = nodemailer.createTransport({
        host: settings.smtpHost,
        port: settings.smtpPort,
        secure: settings.smtpSecure,
        ...(settings.smtpUser ? { auth: { user: settings.smtpUser, pass: settings.smtpPassword || "" } } : {})
    });
    const deviceDarkStyles = "@media (prefers-color-scheme: dark) { .email-page { background-color: #161616 !important; } .email-text { color: #ecedef !important; } .email-muted { color: #ADADAD !important; } .email-rule { border-color: #575757 !important; } .email-button { background-color: #272727 !important; border-color: #575757 !important; color: #ecedef !important; } }";
    const escapedActionUrl = actionUrl ? escapeHtml(actionUrl) : null;

    try {
        await transport.sendMail({
            from: settings.smtpFrom,
            to: email,
            subject,
            text,
            html: `<!doctype html>
<html lang="${languageTag}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light dark">
    <meta name="supported-color-schemes" content="light dark">
    <style>
        body { margin: 0; padding: 0; }
        .email-page { background-color: ${colors.page}; }
        .email-text { color: ${colors.text}; }
        .email-muted { color: ${colors.muted}; }
        .email-rule { border-color: ${colors.border}; }
        .email-button { background-color: ${colors.button}; border: 1px solid ${colors.border}; color: ${colors.text}; }
        @media only screen and (max-width: 600px) {
            .email-content { padding: 36px 20px !important; }
        }
        ${deviceDarkStyles}
    </style>
</head>
<body class="email-page" style="background-color:${colors.page};font-family:Arial,Helvetica,sans-serif;">
    <table class="email-page" role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:${colors.page};padding:36px 16px;">
        <tr><td align="center">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;">
                <tr><td align="center" style="padding:0 0 28px;">
                    <img src="cid:cloud-app-icon" width="48" height="48" alt="Cloud Storage" style="display:block;width:48px;height:48px;border:0;border-radius:11px;">
                </td></tr>
                <tr><td class="email-content" align="center" style="padding:0 30px 42px;">
                    <h1 class="email-text" style="margin:0 0 14px;font-size:30px;line-height:1.2;font-weight:700;letter-spacing:-0.5px;color:${colors.text};">${escapeHtml(title)}</h1>
                    ${paragraphs.map((paragraph) => `<p class="email-muted" style="margin:0 0 28px;font-size:16px;line-height:1.5;color:${colors.muted};">${escapeHtml(paragraph)}</p>`).join("")}
                    ${buttonLabel && escapedActionUrl ? `<a class="email-button" href="${escapedActionUrl}" style="display:inline-block;padding:13px 28px;border:1px solid ${colors.border};border-radius:10px;background-color:${colors.button};color:${colors.text};font-size:16px;font-weight:700;text-decoration:none;">${escapeHtml(buttonLabel)}</a>` : ""}
                    <p class="email-muted" style="margin:${buttonLabel && escapedActionUrl ? "22px 0 0" : "0"};font-size:13px;line-height:1.5;color:${colors.muted};">${escapeHtml(note)}</p>
                </td></tr>
                ${escapedActionUrl && linkPrompt ? `<tr><td class="email-rule" style="border-top:1px solid ${colors.border};padding-top:18px;">
                    <p class="email-muted" style="margin:0 0 8px;font-size:12px;line-height:1.5;color:${colors.muted};">${escapeHtml(linkPrompt)}</p>
                    <a href="${escapedActionUrl}" class="email-muted" style="font-size:12px;line-height:1.5;color:${colors.muted};word-break:break-all;">${escapedActionUrl}</a>
                </td></tr>` : ""}
            </table>
        </td></tr>
    </table>
</body>
</html>`,
            attachments: [{
                filename: "cloud-icon.png",
                path: path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "assets", "logo", "rounded-192x192.png"),
                cid: "cloud-app-icon"
            }]
        });
    } finally {
        transport.close();
    }
}

export async function sendPasswordResetEmail(email, token) {
    const siteUrl = await getSiteUrl();
    const resetUrl = new URL(withBasePath(`/reset-password?token=${encodeURIComponent(token)}`), siteUrl).toString();
    await sendLocalizedEmail(email, "passwordReset", undefined, { resetUrl }, { actionUrl: resetUrl });
}

export async function sendAccountDisabledEmail(email) {
    await sendLocalizedEmail(email, "accountDisabled");
}

export async function sendAccountEnabledEmail(email) {
    await sendLocalizedEmail(email, "accountEnabled");
}

export async function sendAccountDeletionEmail(email, deletionDate, cancelUrl) {
    const language = await resolveEmailLanguage(email);
    const locale = language === "pl" ? "pl-PL" : "en-GB";
    const formattedDate = deletionDate.toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
    await sendLocalizedEmail(email, "accountDeletionScheduled", language, {
        date: formattedDate,
        cancelUrl: cancelUrl || ""
    }, {
        cancelUrl,
        actionUrl: cancelUrl
    });
}

export async function sendDeletionCancelledEmail(email) {
    const loginUrl = new URL(withBasePath("/login"), await getSiteUrl()).toString();
    await sendLocalizedEmail(email, "deletionCancelled", undefined, { loginUrl }, { actionUrl: loginUrl });
}

export async function sendAccountRemovedEmail(email, language) {
    await sendLocalizedEmail(email, "accountRemoved", language);
}

export async function sendAutoUpdateEmail(email, details) {
    await sendLocalizedEmail(email, "autoUpdateCompleted", undefined, {
        version: details.version,
        releaseUrl: details.releaseUrl,
        publishedAt: details.publishedAt,
        updatedAt: details.updatedAt,
        packageManager: details.packageManager
    }, {
        actionUrl: details.releaseUrl
    });
}

export async function sendAutoUpdateFailureEmail(email, details) {
    await sendLocalizedEmail(email, "autoUpdateFailed", undefined, {
        version: details.version,
        message: details.message,
        failedAt: details.failedAt
    });
}
