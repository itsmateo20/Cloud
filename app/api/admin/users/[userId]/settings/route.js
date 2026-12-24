// app/api/admin/users/[userId]/settings/route.js

import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getSession } from "@/lib/session";
import { ensureAdminSession, parseUserId, getUserForAdmin } from "@/lib/adminAuth";

const validThemes = ["light", "dark", "high-contrast", "device"];
const validViews = ["extraLargeIcons", "largeIcons", "mediumIcons", "smallIcons", "list", "details", "tiles"];
const validSorts = ["name", "date", "size", "type"];
const validQualities = ["best", "medium", "low"];
const validThumbnailResolutions = ["high", "medium", "low"];
const validLanguages = ["en_UK", "en_GB", "en_US", "pl_PL", "en", "pl"];
const validMenuLayouts = ["slide-away", "compact-rail"];

const normalizeStoredLanguage = (language) => {
    if (language === "pl") return "pl_PL";
    if (["en", "en_US", "en_GB"].includes(language)) return "en_UK";
    return language;
};

function validateSettings(data) {
    if (data.theme && !validThemes.includes(data.theme)) return "Invalid theme";
    if (data.defaultView && !validViews.includes(data.defaultView)) return "Invalid default view";
    if (data.defaultSort && !validSorts.includes(data.defaultSort)) return "Invalid default sort";
    if (data.imageQuality && !validQualities.includes(data.imageQuality)) return "Invalid image quality";
    if (data.uploadQuality && !validQualities.includes(data.uploadQuality)) return "Invalid upload quality";
    if (data.thumbnailResolution && !validThumbnailResolutions.includes(data.thumbnailResolution)) return "Invalid thumbnail resolution";
    if (data.language !== undefined && !validLanguages.includes(data.language)) return "Invalid language";
    if (data.menuLayoutStyle !== undefined && !validMenuLayouts.includes(data.menuLayoutStyle)) return "Invalid menu layout style";
    if (data.trashEnabled !== undefined && typeof data.trashEnabled !== "boolean") return "Invalid bin setting";
    if (data.trashRetentionDays !== undefined && (!Number.isInteger(Number(data.trashRetentionDays)) || Number(data.trashRetentionDays) < 1 || Number(data.trashRetentionDays) > 3650)) return "Invalid bin retention period";
    return null;
}

export async function GET(_req, context) {
    try {
        const session = await getSession();
        const adminCheck = await ensureAdminSession(session);
        if (!adminCheck.success) {
            return NextResponse.json(adminCheck.response, { status: adminCheck.status });
        }

        const params = await context.params;
        const userId = parseUserId(params?.userId);
        if (!userId) {
            return NextResponse.json({ success: false, code: "invalid_user_id", message: "Invalid user id" }, { status: 400 });
        }

        const user = await getUserForAdmin(userId);
        if (!user) {
            return NextResponse.json({ success: false, code: "user_not_found", message: "User not found" }, { status: 404 });
        }

        let settings = user.settings;
        if (!settings) {
            const appSettings = await prisma.appSettings.findUnique({
                where: { id: 1 },
                select: { defaultLanguage: true }
            });
            settings = await prisma.userSettings.create({
                data: {
                    userId,
                    theme: "device",
                    language: appSettings?.defaultLanguage || "en_UK",
                    defaultView: "details",
                    defaultSort: "name",
                    imageQuality: "best",
                    uploadQuality: "best",
                    thumbnailResolution: "medium",
                }
            });
        } else {
            const normalizedLanguage = normalizeStoredLanguage(settings.language);
            if (settings.language !== normalizedLanguage) {
                settings = await prisma.userSettings.update({
                    where: { userId },
                    data: { language: normalizedLanguage }
                });
            }
        }

        return NextResponse.json({ success: true, settings });
    } catch {
        return NextResponse.json({ success: false, code: "admin_user_settings_get_failed", message: "Failed to fetch user settings" }, { status: 500 });
    }
}

export async function POST(req, context) {
    try {
        const session = await getSession();
        const adminCheck = await ensureAdminSession(session);
        if (!adminCheck.success) {
            return NextResponse.json(adminCheck.response, { status: adminCheck.status });
        }

        const params = await context.params;
        const userId = parseUserId(params?.userId);
        if (!userId) {
            return NextResponse.json({ success: false, code: "invalid_user_id", message: "Invalid user id" }, { status: 400 });
        }

        const payload = await req.json();
        const validationError = validateSettings(payload || {});
        if (validationError) {
            return NextResponse.json({ success: false, code: "invalid_settings", message: validationError }, { status: 400 });
        }

        const updateData = {};
        if (payload.theme !== undefined) updateData.theme = payload.theme;
        if (payload.language !== undefined) updateData.language = normalizeStoredLanguage(payload.language);
        if (payload.defaultView !== undefined) updateData.defaultView = payload.defaultView;
        if (payload.defaultSort !== undefined) updateData.defaultSort = payload.defaultSort;
        if (payload.imageQuality !== undefined) updateData.imageQuality = payload.imageQuality;
        if (payload.uploadQuality !== undefined) updateData.uploadQuality = payload.uploadQuality;
        if (payload.thumbnailResolution !== undefined) updateData.thumbnailResolution = payload.thumbnailResolution;
        if (payload.trashEnabled !== undefined) updateData.trashEnabled = payload.trashEnabled;
        if (payload.trashRetentionDays !== undefined) updateData.trashRetentionDays = Number(payload.trashRetentionDays);
        if (payload.menuLayoutStyle !== undefined) updateData.menuLayoutStyle = payload.menuLayoutStyle;

        const appSettings = payload.language === undefined
            ? await prisma.appSettings.findUnique({
                where: { id: 1 },
                select: { defaultLanguage: true }
            })
            : null;
        const settings = await prisma.userSettings.upsert({
            where: { userId },
            update: updateData,
            create: {
                userId,
                theme: payload.theme || "device",
                language: normalizeStoredLanguage(payload.language || appSettings?.defaultLanguage || "en_UK"),
                defaultView: payload.defaultView || "details",
                defaultSort: payload.defaultSort || "name",
                imageQuality: payload.imageQuality || "best",
                uploadQuality: payload.uploadQuality || "best",
                thumbnailResolution: payload.thumbnailResolution || "medium",
                trashEnabled: payload.trashEnabled ?? true,
                trashRetentionDays: payload.trashRetentionDays === undefined ? 30 : Number(payload.trashRetentionDays),
                menuLayoutStyle: payload.menuLayoutStyle || "compact-rail",
            }
        });

        return NextResponse.json({ success: true, settings });
    } catch {
        return NextResponse.json({ success: false, code: "admin_user_settings_update_failed", message: "Failed to update user settings" }, { status: 500 });
    }
}
