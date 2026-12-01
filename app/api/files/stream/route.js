// app/api/files/stream/route.js

import { getSession } from "@/lib/session";
import prisma from "@/lib/db";
import { verifyFolderOwnership } from "@/lib/folderAuth";
import { NextResponse } from "next/server";
import fs from "fs/promises";
import { createReadStream } from "fs";
import path from "path";
import { resolveUserUploadPath } from "@/lib/paths";
import { getMimeType } from "@/lib/mimeTypes";
import { Readable } from "stream";

export async function GET(req) {
    try {
        const url = new URL(req.url);
        const filePath = url.searchParams.get('path');
        const session = await getSession();
        if (!session) {
            return NextResponse.json({ success: false, code: "unauthorized" }, { status: 401 });
        }

        const { id: userId } = session.user;
        const folderVerification = await verifyFolderOwnership(userId);
        if (!folderVerification.isValid) {
            return NextResponse.json({
                success: false,
                code: "folder_auth_failed",
                message: "Folder authentication failed: " + folderVerification.error
            }, { status: 403 });
        }

        if (!filePath) {
            return NextResponse.json({
                success: false,
                code: "explorer_invalid_request",
                message: "File path is required"
            }, { status: 400 });
        }

        const resolvedPath = resolveUserUploadPath(userId, filePath);
        if (!resolvedPath.isInside) {
            return NextResponse.json({
                success: false,
                code: "explorer_invalid_path",
                message: "Invalid file path"
            }, { status: 403 });
        }

        return await streamFile(req, resolvedPath.resolvedPath);

    } catch (error) {

        return NextResponse.json({
            success: false,
            code: "explorer_stream_failed",
            message: "File streaming failed"
        }, { status: 500 });
    }
}

async function streamFile(req, filePath, fileName = null) {
    try {
        const stat = await fs.stat(filePath);

        if (stat.isDirectory()) {
            return NextResponse.json({
                success: false,
                code: "explorer_failed_stream_folder",
                message: "Cannot stream a folder"
            }, { status: 400 });
        }

        const range = req.headers.get('range');
        const fileSize = stat.size;
        const displayName = fileName || path.basename(filePath);
        const contentType = getMimeType(displayName);
        const canUseRange = Boolean(range);

        if (canUseRange) {
            const match = /^bytes=(\d*)-(\d*)$/.exec(range);
            if (!match) {
                return new Response('Range Not Satisfiable', {
                    status: 416,
                    headers: { 'Content-Range': `bytes */${fileSize}` }
                });
            }
            const start = match[1]
                ? Number(match[1])
                : Math.max(0, fileSize - Number(match[2]));
            const end = match[1] && match[2]
                ? Math.min(Number(match[2]), fileSize - 1)
                : fileSize - 1;
            const chunksize = (end - start) + 1;
            if (!fileSize || start >= fileSize || start > end || !chunksize) {
                return new Response('Range Not Satisfiable', {
                    status: 416,
                    headers: { 'Content-Range': `bytes */${fileSize}` }
                });
            }

            const headers = {
                'Content-Range': `bytes ${start}-${end}/${fileSize}`,
                'Accept-Ranges': 'bytes',
                'Content-Length': chunksize.toString(),
                'Content-Type': contentType,
                'Cache-Control': 'no-cache',
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
                'Access-Control-Allow-Headers': 'Range, Content-Type'
            };

            return new Response(Readable.toWeb(createReadStream(filePath, { start, end })), {
                status: 206,
                headers
            });
        }

        const headers = {
            'Content-Length': fileSize.toString(),
            'Content-Type': contentType,
            'Accept-Ranges': 'bytes',
            'Cache-Control': 'no-cache',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
            'Access-Control-Allow-Headers': 'Range, Content-Type'
        };

        return new Response(Readable.toWeb(createReadStream(filePath)), {
            status: 200,
            headers
        });

    } catch (fileError) {

        if (fileError.code === 'ENOENT') {
            return NextResponse.json({
                success: false,
                code: "explorer_file_not_found",
                message: "File not found"
            }, { status: 404 });
        }

        return NextResponse.json({
            success: false,
            code: "explorer_file_invalid",
            message: "File streaming failed"
        }, { status: 500 });
    }
}

export async function OPTIONS(req) {
    return new Response(null, {
        status: 200,
        headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
            'Access-Control-Allow-Headers': 'Range, Content-Type, Authorization',
            'Access-Control-Max-Age': '86400'
        }
    });
}
