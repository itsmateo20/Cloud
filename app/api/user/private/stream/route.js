// app/api/user/private/stream/route.js

import { NextResponse } from "next/server";
import fs from "fs/promises";
import { createReadStream } from "fs";
import path from "path";
import { Readable } from "stream";
import { getSession } from "@/lib/session";
import { getUserUploadPath } from "@/lib/paths";
import { isPrivateAccess } from "@/lib/privateAccess";
import { getMimeType } from "@/lib/mimeTypes";

export async function GET(req) {
    const session = await getSession();
    if (!session?.success || !session.user?.id) return NextResponse.json({ success: false, code: "unauthorized" }, { status: 401 });
    if (!await isPrivateAccess(session.user.id)) return NextResponse.json({ success: false, code: "private_locked" }, { status: 403 });

    const filePath = new URL(req.url).searchParams.get("path") || "";
    const root = path.join(/*turbopackIgnore: true*/ getUserUploadPath(session.user.id), ".private");
    const target = path.resolve(/*turbopackIgnore: true*/ root, filePath);
    const relative = path.relative(root, target);
    if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) return NextResponse.json({ success: false, code: "invalid_path" }, { status: 400 });

    try {
        const stat = await fs.stat(target);
        if (!stat.isFile()) return NextResponse.json({ success: false, code: "file_not_found" }, { status: 404 });
        const download = new URL(req.url).searchParams.get("download") === "1";
        const range = req.headers.get("range");
        let start = 0;
        let end = stat.size - 1;
        let status = 200;
        if (range) {
            const match = /^bytes=(\d*)-(\d*)$/.exec(range);
            if (!match) {
                return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${stat.size}` } });
            }
            start = match[1] ? Number(match[1]) : Math.max(0, stat.size - Number(match[2]));
            end = match[1] && match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
            if (!stat.size || start >= stat.size || start > end) {
                return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${stat.size}` } });
            }
            status = 206;
        }
        const headers = {
            "Content-Type": getMimeType(path.basename(target)),
            "Content-Length": String(end - start + 1),
            "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${encodeURIComponent(path.basename(target))}"`,
            "Cache-Control": "private, max-age=60",
            "Accept-Ranges": "bytes"
        };
        if (status === 206) headers["Content-Range"] = `bytes ${start}-${end}/${stat.size}`;
        return new Response(Readable.toWeb(createReadStream(target, status === 206 ? { start, end } : undefined)), {
            status,
            headers
        });
    } catch {
        return NextResponse.json({ success: false, code: "file_not_found" }, { status: 404 });
    }
}
