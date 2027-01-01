// app/api/files/zip/route.js

import { getSession } from "@/lib/session";
import { verifyFolderOwnership } from "@/lib/folderAuth";
import { NextResponse } from "next/server";
import fs from "fs/promises";
import { createReadStream } from "fs";
import path from "path";
import { ZipArchive } from "archiver";
import sanitizeFilename from "sanitize-filename";
import { getUserUploadPath, resolvePathWithinBase } from "@/lib/paths";

export async function POST(req) {
    try {
        const session = await getSession();
        if (!session) {
            return NextResponse.json({
                success: false,
                code: 'unauthorized',
                message: 'Authentication required'
            }, { status: 401 });
        }

        const userId = session.user.id;
        const folderVerification = await verifyFolderOwnership(userId);
        if (!folderVerification.isValid) {
            return NextResponse.json({
                success: false,
                code: "folder_auth_failed",
                message: "Folder authentication failed: " + folderVerification.error
            }, { status: 403 });
        }

        const body = await req.json();
        const { files, zipName } = body;

        if (!files || !Array.isArray(files) || files.length === 0) {
            return NextResponse.json({
                success: false,
                code: 'missing_files',
                message: 'Files list is required and must be a non-empty array'
            }, { status: 400 });
        }

        const userFolder = getUserUploadPath(userId);
        const sanitizedZipName = `${sanitizeFilename(zipName || 'download') || 'download'}.zip`;

        const validatedFiles = [];
        const seenPaths = new Set();

        const addFileIfValid = async (relativePath) => {
            const normalizedRelative = String(relativePath || '').replace(/\\/g, '/').replace(/^\/+/, '');
            const resolvedPath = resolvePathWithinBase(userFolder, normalizedRelative);

            if (!resolvedPath.isInside) {
                return NextResponse.json({
                    success: false,
                    code: "invalid_path",
                    message: `Invalid file path: ${relativePath}`
                }, { status: 400 });
            }

            const fullPath = resolvedPath.resolvedPath;

            let stat;
            try {
                stat = await fs.stat(fullPath);
            } catch {
                return null;
            }

            if (stat.isFile()) {
                if (!seenPaths.has(fullPath)) {
                    seenPaths.add(fullPath);
                    validatedFiles.push({
                        filePath: normalizedRelative,
                        archivePath: normalizedRelative,
                        fullPath,
                        size: stat.size,
                        mtime: stat.mtime
                    });
                }
                return null;
            }

            if (stat.isDirectory()) {
                const walk = async (dirPath) => {
                    const entries = await fs.readdir(dirPath, { withFileTypes: true });
                    for (const entry of entries) {
                        const entryFullPath = path.join(/*turbopackIgnore: true*/ dirPath, entry.name);
                        const entryRelativePath = path.relative(userFolder, entryFullPath).replace(/\\/g, '/');
                        if (entry.isDirectory()) {
                            await walk(entryFullPath);
                        } else if (entry.isFile()) {
                            if (seenPaths.has(entryFullPath)) continue;
                            const entryStat = await fs.stat(entryFullPath);
                            seenPaths.add(entryFullPath);
                            validatedFiles.push({
                                filePath: entryRelativePath,
                                archivePath: entryRelativePath,
                                fullPath: entryFullPath,
                                size: entryStat.size,
                                mtime: entryStat.mtime
                            });
                        }
                    }
                };

                await walk(fullPath);
            }

            return null;
        };

        for (const filePath of files) {
            if (!filePath || typeof filePath !== 'string') continue;
            const invalidResponse = await addFileIfValid(filePath);
            if (invalidResponse) {
                return invalidResponse;
            }
        }

        if (validatedFiles.length === 0) {
            return NextResponse.json({
                success: false,
                code: 'no_valid_files',
                message: 'No valid files found'
            }, { status: 400 });
        }

        const archive = new ZipArchive({ zlib: { level: 9 } });

        let archiveFinalized = false;
        let hasError = false;

        const readableStream = new ReadableStream({
            start(controller) {
                archive.on('data', (chunk) => {
                    if (!hasError) controller.enqueue(new Uint8Array(chunk));
                });

                archive.on('end', () => {
                    if (!hasError) controller.close();
                });

                archive.on('error', (error) => {

                    hasError = true;
                    controller.error(error);
                });

                archive.on('warning', (warning) => {

                });

                const addFilesToArchive = async () => {
                    try {
                        for (const file of validatedFiles) {
                            if (hasError) break;

                            const relativePath = file.archivePath.replace(/\\/g, '/');

                            try {
                                const stream = createReadStream(file.fullPath);

                                stream.on('error', (streamError) => {
                                });

                                archive.append(stream, {
                                    name: relativePath,
                                    date: file.mtime
                                });

                            } catch (fileError) {

                            }
                        }

                        if (!hasError && !archiveFinalized) {
                            archiveFinalized = true;

                            await archive.finalize();
                        }

                    } catch (error) {

                        hasError = true;
                        controller.error(error);
                    }
                };

                addFilesToArchive();
            },

            cancel() {
                hasError = true;
                if (!archiveFinalized) archive.destroy();
            }
        });

        return new Response(readableStream, {
            headers: {
                'Content-Type': 'application/zip',
                'Content-Disposition': `attachment; filename="${encodeURIComponent(sanitizedZipName)}"`,
                'Cache-Control': 'no-cache'
            }
        });

    } catch (error) {

        return NextResponse.json({
            success: false,
            code: 'internal_error',
            message: 'Failed to create ZIP file'
        }, { status: 500 });
    }
}
