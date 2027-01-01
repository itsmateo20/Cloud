import { NextResponse } from "next/server";
import fs from "fs/promises";
import { createReadStream } from "fs";
import path from "path";
import { Readable } from "stream";
import { getSession } from "@/lib/session";
import { getTrashEntries } from "@/lib/trash";
import { getMimeType } from "@/lib/mimeTypes";
import { getUserUploadPath } from "@/lib/paths";

export async function GET(req) {
    try {
        const session = await getSession();
        if (!session?.success || !session.user?.id) return NextResponse.json({ success: false, code: "unauthorized" }, { status: 401 });

        const id = new URL(req.url).searchParams.get("id");
        const entry = (await getTrashEntries(session.user.id)).find((item) => item.id === id);
        if (!entry || entry.type !== "file") return NextResponse.json({ success: false, code: "trash_file_not_found" }, { status: 404 });

        const filePath = path.join(/*turbopackIgnore: true*/ getUserUploadPath(session.user.id), ".trash", entry.id);
        const stat = await fs.stat(filePath);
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
            "Content-Type": getMimeType(entry.name),
            "Content-Length": String(end - start + 1),
            "Content-Disposition": `inline; filename="${encodeURIComponent(entry.name)}"`,
            "Cache-Control": "private, max-age=60",
            "Accept-Ranges": "bytes"
        };
        if (status === 206) headers["Content-Range"] = `bytes ${start}-${end}/${stat.size}`;
        return new Response(Readable.toWeb(createReadStream(filePath, status === 206 ? { start, end } : undefined)), { status, headers });
    } catch {
        return NextResponse.json({ success: false, code: "trash_preview_failed" }, { status: 404 });
    }
}