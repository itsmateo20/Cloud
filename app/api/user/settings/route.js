// app/api/user/settings/route.js
import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import prisma from "@/lib/db";

const normalizeStoredLanguage = (language) => {
    if (language === 'pl') return 'pl_PL';
    if (['en', 'en_US', 'en_GB'].includes(language)) return 'en_UK';
    return language;
};

export async function GET() {
    try {
        const session = await getSession();
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
        }

        const userId = session.user.id;
        const appSettings = await prisma.appSettings.findUnique({
            where: { id: 1 },
            select: { defaultLanguage: true }
        });

        let userSettings = await prisma.userSettings.upsert({
            where: { userId },
            update: {},
            create: {
                userId,
                theme: 'device',
                language: appSettings?.defaultLanguage || 'en_UK',
                defaultView: 'details',
                defaultSort: 'name',
                imageQuality: 'best',
                uploadQuality: 'best',
                thumbnailResolution: 'medium',
                trashEnabled: true,
                trashRetentionDays: 30
            }
        });

        const normalizedLanguage = normalizeStoredLanguage(userSettings.language);
        if (userSettings.language !== normalizedLanguage) {
            userSettings = await prisma.userSettings.update({
                where: { userId },
                data: { language: normalizedLanguage }
            });
        }

        return NextResponse.json({
            success: true,
            settings: {
                theme: userSettings.theme,
                language: userSettings.language,
                defaultView: userSettings.defaultView,
                defaultSort: userSettings.defaultSort,
                imageQuality: userSettings.imageQuality,
                uploadQuality: userSettings.uploadQuality,
                thumbnailResolution: userSettings.thumbnailResolution,
                trashEnabled: userSettings.trashEnabled,
                trashRetentionDays: userSettings.trashRetentionDays
            }
        });
    } catch (error) {
        return NextResponse.json({
            success: false,
            message: 'Failed to fetch settings'
        }, { status: 500 });
    }
}

export async function POST(req) {
    try {
        const session = await getSession();
        if (!session?.user?.id) {
            return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
        }

        const userId = session.user.id;
        const { theme, language, defaultView, defaultSort, imageQuality, uploadQuality, thumbnailResolution, trashEnabled, trashRetentionDays } = await req.json();

        const validThemes = ['light', 'dark', 'high-contrast', 'device'];
        const validViews = ['extraLargeIcons', 'largeIcons', 'mediumIcons', 'smallIcons', 'list', 'details', 'tiles'];
        const validSorts = ['name', 'date', 'size', 'type'];
        const validQualities = ['best', 'medium', 'low'];
        const validThumbnailResolutions = ['high', 'medium', 'low'];
        const validLanguages = ['en_UK', 'en_GB', 'en_US', 'pl_PL', 'en', 'pl'];
        if (trashRetentionDays !== undefined && (!Number.isInteger(Number(trashRetentionDays)) || Number(trashRetentionDays) < 1 || Number(trashRetentionDays) > 3650)) {
            return NextResponse.json({ success: false, message: 'Trash retention must be between 1 and 3650 days' }, { status: 400 });
        }

        if (theme && !validThemes.includes(theme)) {
            return NextResponse.json({ success: false, message: 'Invalid theme' }, { status: 400 });
        }

        if (defaultView && !validViews.includes(defaultView)) {
            return NextResponse.json({ success: false, message: 'Invalid default view' }, { status: 400 });
        }

        if (defaultSort && !validSorts.includes(defaultSort)) {
            return NextResponse.json({ success: false, message: 'Invalid default sort' }, { status: 400 });
        }

        if (imageQuality && !validQualities.includes(imageQuality)) {
            return NextResponse.json({ success: false, message: 'Invalid image quality' }, { status: 400 });
        }

        if (uploadQuality && !validQualities.includes(uploadQuality)) {
            return NextResponse.json({ success: false, message: 'Invalid upload quality' }, { status: 400 });
        }

        if (thumbnailResolution && !validThumbnailResolutions.includes(thumbnailResolution)) {
            return NextResponse.json({ success: false, message: 'Invalid thumbnail resolution' }, { status: 400 });
        }

        if (language !== undefined && !validLanguages.includes(language)) {
            return NextResponse.json({ success: false, message: 'Invalid language' }, { status: 400 });
        }

        const updateData = {};
        if (theme !== undefined) updateData.theme = theme;
        if (language !== undefined) updateData.language = normalizeStoredLanguage(language);
        if (defaultView !== undefined) updateData.defaultView = defaultView;
        if (defaultSort !== undefined) updateData.defaultSort = defaultSort;
        if (imageQuality !== undefined) updateData.imageQuality = imageQuality;
        if (uploadQuality !== undefined) updateData.uploadQuality = uploadQuality;
        if (thumbnailResolution !== undefined) updateData.thumbnailResolution = thumbnailResolution;
        if (trashEnabled !== undefined) updateData.trashEnabled = Boolean(trashEnabled);
        if (trashRetentionDays !== undefined) updateData.trashRetentionDays = Number(trashRetentionDays);

        const appSettings = language === undefined
            ? await prisma.appSettings.findUnique({
                where: { id: 1 },
                select: { defaultLanguage: true }
            })
            : null;
        const userSettings = await prisma.userSettings.upsert({
            where: { userId: userId },
            update: updateData,
            create: {
                userId: userId,
                theme: theme || 'device',
                language: normalizeStoredLanguage(language || appSettings?.defaultLanguage || 'en_UK'),
                defaultView: defaultView || 'details',
                defaultSort: defaultSort || 'name',
                imageQuality: imageQuality || 'best',
                uploadQuality: uploadQuality || 'best',
                thumbnailResolution: thumbnailResolution || 'medium',
                trashEnabled: trashEnabled === undefined ? true : Boolean(trashEnabled),
                trashRetentionDays: trashRetentionDays === undefined ? 30 : Number(trashRetentionDays)
            }
        });

        return NextResponse.json({
            success: true,
            message: 'Settings updated successfully',
            settings: {
                theme: userSettings.theme,
                language: userSettings.language,
                defaultView: userSettings.defaultView,
                defaultSort: userSettings.defaultSort,
                imageQuality: userSettings.imageQuality,
                uploadQuality: userSettings.uploadQuality,
                thumbnailResolution: userSettings.thumbnailResolution,
                trashEnabled: userSettings.trashEnabled,
                trashRetentionDays: userSettings.trashRetentionDays
            }
        });
    } catch (error) {
        return NextResponse.json({
            success: false,
            message: 'Failed to update settings'
        }, { status: 500 });
    }
}