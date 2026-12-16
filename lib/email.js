// lib/email.js

import nodemailer from "nodemailer";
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

export async function sendPasswordResetEmail(email, token) {
    const settings = await prisma.appSettings.findUnique({ where: { id: 1 } });
    if (!settings?.smtpHost || !settings.smtpPort || !settings.smtpFrom) {
        throw new Error("Email delivery is not configured");
    }

    const transport = nodemailer.createTransport({
        host: settings.smtpHost,
        port: settings.smtpPort,
        secure: settings.smtpSecure,
        ...(settings.smtpUser ? { auth: { user: settings.smtpUser, pass: settings.smtpPassword || "" } } : {})
    });
    const siteUrl = await getSiteUrl();
    const resetUrl = new URL(withBasePath(`/reset-password?token=${encodeURIComponent(token)}`), siteUrl).toString();

    try {
        await transport.sendMail({
            from: settings.smtpFrom,
            to: email,
            subject: "Reset your Cloud password",
            text: `Use this link to reset your password. It expires in one hour:\n\n${resetUrl}\n\nIf you did not request a password reset, you can ignore this email.`,
            html: `<p>Use this link to reset your password. It expires in one hour:</p><p><a href="${resetUrl}">Reset password</a></p><p>If you did not request a password reset, you can ignore this email.</p>`
        });
    } finally {
        transport.close();
    }
}
