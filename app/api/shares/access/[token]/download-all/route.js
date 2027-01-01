// app/api/shares/access/[token]/download-all/route.js

import { NextResponse } from "next/server";
import fs from "fs/promises";
import { createReadStream } from "fs";
import path from "path";
import { ZipArchive } from "archiver";
import { getSession } from "@/lib/session";
import { canAccessShare, ensureShareTables, getShareByToken, logShareAccess } from "@/lib/shares";
import { getUserUploadPath, resolvePathWithinBase } from "@/lib/paths";
import sanitizeFilename from "sanitize-filename";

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

async function getAllFilesInDirectory(dirPath, basePath = "") {
    const files = [];
    const entries = await fs.readdir(dirPath, { withFileTypes: true });

    for (const entry of entries) {
        const fullPath = path.join(/*turbopackIgnore: true*/ dirPath, entry.name);
        const relativePath = path.join(/*turbopackIgnore: true*/ basePath, entry.name);

        if (entry.isDirectory()) {
            const nested = await getAllFilesInDirectory(fullPath, relativePath);
            files.push(...nested);
        } else if (entry.isFile()) {
            const stat = await fs.stat(fullPath);
            files.push({
                fullPath,
                relativePath: relativePath.replace(/\\/g, "/"),
                mtime: stat.mtime
            });
        }
    }

    return files;
}

function buildZipStream(files) {
    const archive = new ZipArchive({ zlib: { level: 9 } });
    let archiveFinalized = false;
    let hasError = false;

    const readableStream = new ReadableStream({
        start(controller) {
            archive.on("data", (chunk) => {
                if (!hasError) controller.enqueue(new Uint8Array(chunk));
            });
            archive.on("end", () => {
                if (!hasError) controller.close();
            });
            archive.on("error", (error) => {
                hasError = true;
                controller.error(error);
            });

            const append = async () => {
                for (const file of files) {
                    if (hasError) break;
                    const stream = createReadStream(file.fullPath);
                    archive.append(stream, { name: file.relativePath, date: file.mtime });
                }
                if (!hasError && !archiveFinalized) {
                    archiveFinalized = true;
                    await archive.finalize();
                }
            };

            append();
        },
        cancel() {
            hasError = true;
            if (!archiveFinalized) archive.destroy();
        }
    });

    return readableStream;
}

export async function GET(req, { params }) {
    try {
        const { token } = await params;
        const url = new URL(req.url);
        const passcode = decodePasscodeFromQuery(url);
        const pathsParam = url.searchParams.get("paths");

        await ensureShareTables();
        const share = await getShareByToken(token);
        const session = await getSession();
        const access = await canAccessShare(share, session, passcode);

        const viewerEmail = session?.user ? String(session.user.email || session.user.googleEmail || "") : null;
        const viewerUserId = session?.user?.id ?? null;
        const ipAddress = req.headers.get("x-forwarded-for")?.split(",")?.[0]?.trim() || null;
        const userAgent = req.headers.get("user-agent") || null;

        if (share?.id) {
            await logShareAccess({
                shareId: share.id,
                action: "download_all",
                outcome: access.ok ? "authorized" : access.code,
                viewerEmail,
                viewerUserId,
                ipAddress,
                userAgent
            });
        }

        if (!access.ok) {
            return NextResponse.json({ success: false, code: access.code, message: access.message }, { status: access.status });
        }

        const userFolder = getUserUploadPath(share.ownerId);
        const zipFiles = [];
        const seen = new Set();

        let selectedItems = share.items || [];
        if (pathsParam) {
            let selectedPaths;
            try {
                selectedPaths = JSON.parse(pathsParam);
            } catch {
                selectedPaths = null;
            }
            if (!Array.isArray(selectedPaths) || selectedPaths.length === 0) {
                return NextResponse.json({ success: false, code: "share_selection_empty", message: "No items selected" }, { status: 400 });
            }
            selectedItems = selectedPaths.map((selectedPath) => {
                const normalizedSelectedPath = String(selectedPath || "").replace(/\\/g, "/");
                const matched = (share.items || []).find((shareItem) => {
                    const shareItemPath = String(shareItem.path || "").replace(/\\/g, "/");
                    return normalizedSelectedPath === shareItemPath ||
                        (shareItem.type === "folder" && normalizedSelectedPath.startsWith(`${shareItemPath}/`));
                });
                if (!matched) return null;
                return {
                    ...matched,
                    path: normalizedSelectedPath,
                    name: path.basename(normalizedSelectedPath),
                    type: matched.type === "folder" && normalizedSelectedPath !== String(matched.path || "").replace(/\\/g, "/")
                        ? "folder"
                        : matched.type
                };
            }).filter(Boolean);
        }

        for (const item of selectedItems) {
            const resolved = resolvePathWithinBase(userFolder, item.path);
            if (!resolved.isInside) continue;

            const targetPath = resolved.resolvedPath;

            try {
                const stat = await fs.stat(targetPath);
                if (stat.isDirectory()) {
                    const nested = await getAllFilesInDirectory(targetPath, path.basename(targetPath));
                    for (const file of nested) {
                        const fullPathKey = path.resolve(/*turbopackIgnore: true*/ file.fullPath);
                        if (seen.has(fullPathKey)) continue;
                        seen.add(fullPathKey);
                        zipFiles.push(file);
                    }
                } else if (stat.isFile()) {
                    const relativePath = path.basename(resolved.relativePath);
                    const fullPathKey = path.resolve(/*turbopackIgnore: true*/ targetPath);
                    if (!seen.has(fullPathKey)) {
                        seen.add(fullPathKey);
                        zipFiles.push({ fullPath: targetPath, relativePath, mtime: stat.mtime });
                    }
                }
            } catch {
            }
        }

        if (!zipFiles.length) {
            return NextResponse.json({ success: false, code: "share_empty", message: "No downloadable items in this share" }, { status: 400 });
        }

        await logShareAccess({
            shareId: share.id,
            action: "download_all_zip",
            outcome: "success",
            viewerEmail,
            viewerUserId,
            ipAddress,
            userAgent
        });

        const zipName = `${sanitizeFilename(String(share.name || "share")) || "share"}.zip`;
        const stream = buildZipStream(zipFiles);

        return new Response(stream, {
            status: 200,
            headers: {
                "Content-Type": "application/zip",
                "Content-Disposition": `attachment; filename="${encodeURIComponent(zipName)}"`,
                "Cache-Control": "no-cache"
            }
        });
    } catch {
        return NextResponse.json({ success: false, code: "share_download_all_failed", message: "Failed to download full share" }, { status: 500 });
    }
}
