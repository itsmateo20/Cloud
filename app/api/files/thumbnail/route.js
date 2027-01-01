// app/api/files/thumbnail/route.js

import { NextResponse } from "next/server";
import fs from "fs/promises";
import { createReadStream } from "fs";
import path from "path";
import { getSession } from "@/lib/session";
import sharp from "sharp";
import fsSync from 'fs';
import { resolveUserUploadPath } from "@/lib/paths";
import { verifyFolderOwnership } from "@/lib/folderAuth";
import { RAW_IMAGE_EXTENSIONS } from "@/lib/mimeTypes";
import { Readable } from "stream";

export async function POST(req) {
    const session = await getSession();
    if (!session?.success || !session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!req.headers.get('content-type')?.startsWith('image/jpeg')) {
        return NextResponse.json({ error: "JPEG thumbnail required" }, { status: 415 });
    }

    const filePath = new URL(req.url).searchParams.get("path");
    if (!filePath) {
        return NextResponse.json({ error: "File path is required" }, { status: 400 });
    }

    try {
        const { id: userId } = session.user;
        const folderVerification = await verifyFolderOwnership(userId);
        if (!folderVerification.isValid) {
            return NextResponse.json({ error: "Folder authentication failed" }, { status: 403 });
        }
        const resolvedPath = resolveUserUploadPath(userId, filePath);
        const extension = path.extname(filePath).slice(1).toLowerCase();
        if (!resolvedPath.isInside || !RAW_IMAGE_EXTENSIONS.includes(extension)) {
            return NextResponse.json({ error: "Invalid RAW image path" }, { status: 400 });
        }

        const sourceStat = await fs.stat(resolvedPath.resolvedPath);
        if (!sourceStat.isFile()) {
            return NextResponse.json({ error: "RAW image not found" }, { status: 404 });
        }

        const reader = req.body?.getReader();
        if (!reader) {
            return NextResponse.json({ error: "Thumbnail body is required" }, { status: 400 });
        }

        const chunks = [];
        let totalSize = 0;
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            totalSize += value.byteLength;
            if (totalSize > 8 * 1024 * 1024) {
                await reader.cancel();
                return NextResponse.json({ error: "Thumbnail is too large" }, { status: 413 });
            }
            chunks.push(Buffer.from(value));
        }

        const image = Buffer.concat(chunks);
        if (image.length < 4 || image[0] !== 0xff || image[1] !== 0xd8 || image.at(-2) !== 0xff || image.at(-1) !== 0xd9) {
            return NextResponse.json({ error: "Invalid JPEG thumbnail" }, { status: 400 });
        }

        const thumbnailsDir = path.join(/*turbopackIgnore: true*/ resolveUserUploadPath(userId).basePath, '.thumbnails');
        const cacheFile = path.join(/*turbopackIgnore: true*/ thumbnailsDir, resolvedPath.relativePath + '.raw.thumb.jpg');
        await fs.mkdir(path.dirname(cacheFile), { recursive: true });
        await fs.writeFile(cacheFile, image);

        return NextResponse.json({ success: true });
    } catch {
        return NextResponse.json({ error: "Failed to cache RAW thumbnail" }, { status: 500 });
    }
}

export async function GET(req) {
    const session = await getSession();
    if (!session?.success || !session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const filePath = searchParams.get("path");
    const sizeParam = (searchParams.get('size') || 'medium').toLowerCase();
    const sizeMap = { small: 96, medium: 128, large: 256 };
    const targetSize = sizeMap[sizeParam] || sizeMap.medium;

    if (!filePath) {
        return NextResponse.json({ error: "File path is required" }, { status: 400 });
    }

    try {
        const { id: userId } = session.user;
        const resolvedPath = resolveUserUploadPath(userId, filePath);
        if (!resolvedPath.isInside) {
            return NextResponse.json({ error: "Invalid file path" }, { status: 403 });
        }
        const fullPath = resolvedPath.resolvedPath;
        try {
            await fs.access(fullPath);
        } catch {
            return NextResponse.json({ error: "File not found" }, { status: 404 });
        }

        const fileExtension = path.extname(filePath).toLowerCase();
        const stat = await fs.stat(fullPath);
        const sourceMTimeMs = stat.mtimeMs;
        const etag = `"${sourceMTimeMs}-img-${targetSize}"`;

        const ifNoneMatch = req.headers.get('if-none-match');
        if (ifNoneMatch && ifNoneMatch === etag) {
            return new NextResponse(null, { status: 304, headers: { 'ETag': etag } });
        }
        const isImage = ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.avif'].includes(fileExtension);
        const isVideo = ['.mp4', '.avi', '.mov', '.wmv', '.webm', '.mkv', '.m4v', '.3gp', '.3g2', '.mpg', '.mpeg', '.mts', '.m2ts'].includes(fileExtension);
        const isSvg = fileExtension === '.svg';
        const isRawImage = RAW_IMAGE_EXTENSIONS.includes(fileExtension.slice(1));

        if (isRawImage) {
            const thumbnailsDir = path.join(/*turbopackIgnore: true*/ resolveUserUploadPath(userId).basePath, '.thumbnails');
            const relativeSafe = resolvedPath.relativePath;
            const sourceThumbnail = path.join(/*turbopackIgnore: true*/ thumbnailsDir, relativeSafe + '.raw.thumb.jpg');
            const cacheFile = path.join(/*turbopackIgnore: true*/ thumbnailsDir, relativeSafe + `.raw.thumb.${targetSize}.jpg`);
            await fs.mkdir(path.dirname(cacheFile), { recursive: true });

            try {
                const thumbnailStat = await fs.stat(sourceThumbnail);
                let useCached = false;
                if (thumbnailStat.mtimeMs >= sourceMTimeMs) {
                    try {
                        const cacheStat = await fs.stat(cacheFile);
                        useCached = cacheStat.mtimeMs >= thumbnailStat.mtimeMs;
                    } catch { }
                }

                if (!useCached) {
                    await sharp(sourceThumbnail)
                        .resize(targetSize, targetSize, { fit: 'cover', position: 'centre' })
                        .jpeg({ quality: targetSize <= 96 ? 60 : 72, mozjpeg: true })
                        .toFile(cacheFile);
                }

                const cacheStat = await fs.stat(cacheFile);
                return new NextResponse(Readable.toWeb(createReadStream(cacheFile)), {
                    headers: {
                        'Content-Type': 'image/jpeg',
                        'Content-Length': cacheStat.size.toString(),
                        'Cache-Control': 'private, max-age=2592000',
                        'ETag': etag,
                        'X-Raw-Thumbnail-Ready': 'true'
                    }
                });
            } catch (error) {
                if (error.code !== 'ENOENT') {
                    return NextResponse.json({ error: 'Failed to generate RAW thumbnail' }, { status: 500 });
                }
            }

            return new NextResponse(`
                <svg width="64" height="64" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
                    <rect width="64" height="64" rx="8" fill="#252525"/>
                    <path d="M12 22h8l4-6h16l4 6h8a4 4 0 0 1 4 4v20a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4V26a4 4 0 0 1 4-4Z" fill="#666"/>
                    <circle cx="32" cy="36" r="11" fill="#252525"/>
                    <circle cx="32" cy="36" r="7" fill="#aaa"/>
                    <rect x="19" y="51" width="26" height="9" rx="3" fill="#555"/>
                    <text x="32" y="58" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="7" font-weight="700">RAW</text>
                </svg>`, {
                headers: {
                    'Content-Type': 'image/svg+xml',
                    'Cache-Control': 'no-store',
                    'X-Raw-Thumbnail-Ready': 'false'
                }
            });
        }

        if (isSvg) {
            try {
                const svgStat = await fs.stat(fullPath);
                return new NextResponse(Readable.toWeb(createReadStream(fullPath)), {
                    headers: {
                        'Content-Type': 'image/svg+xml',
                        'Content-Length': svgStat.size.toString(),
                        'Cache-Control': 'public, max-age=2592000, immutable',
                        'ETag': etag,
                        'Expires': new Date(Date.now() + 2592000000).toUTCString()
                    }
                });
            } catch (error) {
                return NextResponse.json({ error: 'Failed to load SVG' }, { status: 500 });
            }
        }

        if (isImage) {
            try {
                const thumbnailsDir = path.join(/*turbopackIgnore: true*/ resolveUserUploadPath(userId).basePath, '.thumbnails');
                const relativeSafe = resolvedPath.relativePath;
                const cacheFile = path.join(/*turbopackIgnore: true*/ thumbnailsDir, relativeSafe + `.thumb.${targetSize}.jpg`);
                await fs.mkdir(path.dirname(cacheFile), { recursive: true });

                let useCached = false;
                if (fsSync.existsSync(cacheFile)) {
                    try {
                        const cacheStat = await fs.stat(cacheFile);
                        if (cacheStat.mtimeMs >= sourceMTimeMs) {
                            useCached = true;
                        }
                    } catch { }
                }

                if (!useCached) {
                    await sharp(fullPath)
                        .resize(targetSize, targetSize, { fit: 'cover', position: 'center' })
                        .jpeg({ quality: targetSize <= 96 ? 60 : 72, mozjpeg: true })
                        .toFile(cacheFile);
                }

                const cacheStat = await fs.stat(cacheFile);
                return new NextResponse(Readable.toWeb(createReadStream(cacheFile)), {
                    headers: {
                        'Content-Type': 'image/jpeg',
                        'Content-Length': cacheStat.size.toString(),
                        'Cache-Control': 'public, max-age=2592000, immutable',
                        'ETag': etag,
                        'Expires': new Date(Date.now() + 2592000000).toUTCString()
                    }
                });
            } catch (error) {

                return NextResponse.json({ error: 'Failed to generate thumbnail' }, { status: 500 });
            }
        } else if (isVideo) {
            const placeholderSvg = `
                <svg width="64" height="64" xmlns="http://www.w3.org/2000/svg">
                    <rect width="64" height="64" fill="#f0f0f0"/>
                    <rect x="14" y="18" width="36" height="28" rx="4" fill="#555"/>
                    <path d="M22 18l6 6-6 6v-12zm10 0l6 6-6 6v-12z" fill="#ddd"/>
                    <path d="M27 34l12 7-12 7z" fill="#fff"/>
                </svg>
            `;
            return new NextResponse(placeholderSvg, {
                headers: {
                    'Content-Type': 'image/svg+xml',
                    'Cache-Control': 'public, max-age=604800',
                    'ETag': etag
                },
            });
        } else {
            return NextResponse.json({ error: "File type not supported for thumbnails" }, { status: 400 });
        }

    } catch (error) {

        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
