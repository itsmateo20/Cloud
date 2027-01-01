// app/api/shares/access/[token]/thumbnail/route.js

import { NextResponse } from "next/server";
import fs from "fs/promises";
import fsSync from "fs";
import path from "path";
import { Readable } from "stream";
import { spawn } from "child_process";
import sharp from "sharp";
import { getSession } from "@/lib/session";
import { canAccessShare, ensureShareTables, getShareByToken } from "@/lib/shares";
import { normalizeRelativeUploadPath } from "@/utils/uploadPath";

function decodePasscodeFromQuery(url) {
    const encoded = url.searchParams.get("pc") || "";
    if (encoded) {
        try {
            const normalized = encoded.replace(/-/g, "+").replace(/_/g, "/");
            const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
            const binary = atob(padded);
            const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
            return new TextDecoder().decode(bytes);
        } catch {
        }
    }

    return url.searchParams.get("passcode") || "";
}

function placeholderSvg(label = "FILE") {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="120" viewBox="0 0 160 120"><rect width="160" height="120" rx="12" fill="#1f2937"/><rect x="14" y="14" width="132" height="92" rx="8" fill="#111827"/><text x="80" y="66" fill="#d1d5db" text-anchor="middle" font-family="Arial" font-size="16" font-weight="700">${label}</text></svg>`;
}

export async function GET(req, { params }) {
    try {
        const { token } = await params;
        const url = new URL(req.url);
        const passcode = decodePasscodeFromQuery(url);
        const itemPath = url.searchParams.get("path");
        const sizeParam = (url.searchParams.get("size") || "medium").toLowerCase();
        const sizeMap = { small: 96, medium: 160, large: 256 };
        const targetSize = sizeMap[sizeParam] || sizeMap.medium;

        if (!itemPath) {
            return NextResponse.json({ success: false, code: "share_path_required", message: "path is required" }, { status: 400 });
        }

        await ensureShareTables();
        const share = await getShareByToken(token);
        const session = await getSession();
        const access = await canAccessShare(share, session, passcode);
        if (!access.ok) {
            return NextResponse.json({ success: false, code: access.code, message: access.message }, { status: access.status });
        }

        const uploadFolder = process.env.UPLOAD_FOLDER?.trim() || "uploads";
        const userFolder = path.resolve(/*turbopackIgnore: true*/ uploadFolder, String(share.ownerId));
        const normalizedItemPath = normalizeRelativeUploadPath(itemPath);
        const itemResolution = {
            basePath: path.resolve(/*turbopackIgnore: true*/ userFolder),
            resolvedPath: normalizedItemPath ? path.resolve(/*turbopackIgnore: true*/ userFolder, normalizedItemPath) : path.resolve(/*turbopackIgnore: true*/ userFolder),
            relativePath: normalizedItemPath,
            isInside: true
        };
        const matchedItem = (share.items || []).find((item) => {
            if (item.path === normalizedItemPath) return true;
            return item.type === "folder" &&
                normalizedItemPath.startsWith(`${item.path}/`);
        });
        if (!matchedItem) {
            return NextResponse.json({ success: false, code: "share_item_not_found", message: "File is not part of this share" }, { status: 404 });
        }

        await fs.access(itemResolution.resolvedPath);
        const itemStat = await fs.stat(itemResolution.resolvedPath);

        if (itemStat.isDirectory()) {
            return new NextResponse(placeholderSvg("FOLDER"), {
                headers: { "Content-Type": "image/svg+xml", "Cache-Control": "private, max-age=120" }
            });
        }

        const relative = path.relative(itemResolution.basePath, itemResolution.resolvedPath);
        const isInside = relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
        if (!isInside) {
            return NextResponse.json({ success: false, code: "share_invalid_path", message: "Invalid path" }, { status: 403 });
        }
        const fullPath = itemResolution.resolvedPath;

        const fileExtension = path.extname(fullPath).toLowerCase();
        const isImage = [".jpg", ".jpeg", ".png", ".gif", ".bmp", ".webp", ".svg"].includes(fileExtension);
        const isVideo = [".mp4", ".avi", ".mov", ".wmv", ".webm", ".mkv"].includes(fileExtension);

        if (fileExtension === ".svg") {
            const svg = await fs.readFile(/*turbopackIgnore: true*/ fullPath, "utf-8");
            return new NextResponse(svg, {
                headers: { "Content-Type": "image/svg+xml", "Cache-Control": "private, max-age=120" }
            });
        }

        if (isImage) {
            const imageBuffer = await fs.readFile(/*turbopackIgnore: true*/ fullPath);
            const outBuffer = await sharp(imageBuffer)
                .resize(targetSize, targetSize, { fit: "cover", position: "center" })
                .jpeg({ quality: targetSize <= 96 ? 60 : 72, mozjpeg: true })
                .toBuffer();

            return new NextResponse(outBuffer, {
                headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=120" }
            });
        }

        if (isVideo) {
            const thumbnailsDir = path.join(/*turbopackIgnore: true*/ userFolder, ".thumbnails");
            const cacheFile = path.join(/*turbopackIgnore: true*/ thumbnailsDir, `${normalizedItemPath}.video.${targetSize}.jpg`);
            await fs.mkdir(path.dirname(cacheFile), { recursive: true });

            let useCached = false;
            if (fsSync.existsSync(cacheFile)) {
                try {
                    const cacheStat = await fs.stat(cacheFile);
                    useCached = cacheStat.mtimeMs >= itemStat.mtimeMs;
                } catch { }
            }

            if (!useCached) {
                const tempFile = `${cacheFile}.tmp.jpg`;
                await new Promise((resolve, reject) => {
                    const proc = spawn("ffmpeg", [
                        "-ss", "0.5",
                        "-i", fullPath,
                        "-frames:v", "1",
                        "-vf", `scale=${targetSize}:-1:force_original_aspect_ratio=decrease`,
                        "-q:v", "4",
                        tempFile
                    ], { stdio: "ignore" });
                    proc.on("error", reject);
                    proc.on("close", async (code) => {
                        if (code !== 0) {
                            reject(new Error("FFMPEG_FAILED"));
                            return;
                        }
                        try {
                            await fs.rename(tempFile, cacheFile);
                            resolve();
                        } catch (error) {
                            reject(error);
                        }
                    });
                });
            }

            const cacheStat = await fs.stat(cacheFile);
            return new NextResponse(Readable.toWeb(fsSync.createReadStream(cacheFile)), {
                headers: {
                    "Content-Type": "image/jpeg",
                    "Content-Length": String(cacheStat.size),
                    "Cache-Control": "private, max-age=120"
                }
            });
        }

        return new NextResponse(placeholderSvg("FILE"), {
            headers: { "Content-Type": "image/svg+xml", "Cache-Control": "private, max-age=120" }
        });
    } catch {
        return new NextResponse(placeholderSvg("FILE"), {
            status: 200,
            headers: { "Content-Type": "image/svg+xml", "Cache-Control": "private, max-age=30" }
        });
    }
}
