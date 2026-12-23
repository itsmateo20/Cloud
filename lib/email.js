// lib/email.js

import nodemailer from "nodemailer";
import path from "path";
import prisma from "@/lib/db";
import { getSiteUrl } from "@/lib/getSiteUrl";
import { withBasePath } from "@/lib/basePath";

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

async function sendStyledEmail({ email, subject, title, paragraphs, note, text, buttonLabel, actionUrl, linkPrompt }) {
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
<html lang="en">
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
                path: path.join(process.cwd(), "public", "assets", "logo", "rounded-192x192.png"),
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

    await sendStyledEmail({
        email,
        subject: "Reset your Cloud Storage password",
        title: "Reset Password",
        paragraphs: ["Use the button below to choose a new password for your cloud storage account."],
        note: "This link expires in one hour. If you didn't request this, you can ignore this email.",
        text: `Use this link to reset your password. It expires in one hour:\n\n${resetUrl}\n\nIf you did not request a password reset, you can ignore this email.`,
        buttonLabel: "Reset Password",
        actionUrl: resetUrl,
        linkPrompt: "Button not working? Copy this link into your browser:"
    });
}

export async function sendAccountDisabledEmail(email) {
    await sendStyledEmail({
        email,
        subject: "Your Cloud Storage account has been disabled",
        title: "Account Disabled",
        paragraphs: ["An administrator has disabled access to your Cloud Storage account."],
        note: "If you believe this is a mistake, please contact the administrator.",
        text: "An administrator has disabled access to your Cloud Storage account. If you believe this is a mistake, please contact the administrator."
    });
}

export async function sendAccountEnabledEmail(email) {
    await sendStyledEmail({
        email,
        subject: "Your Cloud Storage account has been enabled",
        title: "Account Enabled",
        paragraphs: ["An administrator has restored access to your Cloud Storage account. You can sign in again."],
        note: "If you did not expect this change, please contact the administrator.",
        text: "An administrator has restored access to your Cloud Storage account. You can sign in again. If you did not expect this change, please contact the administrator."
    });
}

export async function sendAccountDeletionEmail(email, deletionDate, cancelUrl) {
    const formattedDate = deletionDate.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    const paragraphs = [
        `Your account deletion request has been received. Your account and stored data are scheduled to be permanently deleted on ${formattedDate}.`,
        cancelUrl
            ? "You can cancel this request before that date using the button below."
            : "To cancel this request before that date, contact the administrator."
    ];
    await sendStyledEmail({
        email,
        subject: "Your Cloud Storage account deletion is scheduled",
        title: "Account Deletion Scheduled",
        paragraphs,
        note: "If you did not request this, cancel the deletion and contact the administrator.",
        text: `${paragraphs.join("\n\n")}\n\n${cancelUrl ? `If you did not request this, cancel the deletion and contact the administrator:\n\n${cancelUrl}` : "If you did not request this, contact the administrator."}`,
        buttonLabel: cancelUrl ? "Cancel Deletion" : undefined,
        actionUrl: cancelUrl,
        linkPrompt: cancelUrl ? "Button not working? Open this link to review or cancel deletion:" : undefined
    });
}

export async function sendDeletionCancelledEmail(email) {
    const loginUrl = new URL(withBasePath("/login"), await getSiteUrl()).toString();
    await sendStyledEmail({
        email,
        subject: "Your Cloud Storage account deletion was cancelled",
        title: "Deletion Cancelled",
        paragraphs: ["Your request to delete your account has been cancelled. Your account and stored data remain available."],
        note: "If you did not cancel this request, please contact the administrator.",
        text: `Your request to delete your account has been cancelled. Your account and stored data remain available.\n\nSign in to your account:\n${loginUrl}\n\nIf you did not cancel this request, please contact the administrator.`,
        buttonLabel: "Log In",
        actionUrl: loginUrl,
        linkPrompt: "Button not working? Open this link to sign in:"
    });
}

export async function sendAccountRemovedEmail(email) {
    await sendStyledEmail({
        email,
        subject: "Your Cloud Storage account has been permanently deleted",
        title: "Account Permanently Deleted",
        paragraphs: ["An administrator has permanently deleted your Cloud Storage account and its stored data. This action cannot be undone."],
        note: "If you believe this is a mistake, please contact the administrator.",
        text: "An administrator has permanently deleted your Cloud Storage account and its stored data. This action cannot be undone. If you believe this is a mistake, please contact the administrator."
    });
}
