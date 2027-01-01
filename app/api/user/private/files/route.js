// app/api/user/private/files/route.js

import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { getSession } from "@/lib/session";
import { getUserUploadPath } from "@/lib/paths";
import { isPrivateAccess } from "@/lib/privateAccess";
import sanitizeFilename from "sanitize-filename";

const isReservedPrivatePath = (requestedPath) => String(requestedPath || "")
    .replace(/\\/g, "/")
    .split("/")
    .filter(Boolean)
    .some((segment) => segment === ".trash");

export async function GET(req) {
    const session = await getSession();
    if (!session?.success || !session.user?.id) return NextResponse.json({ success: false, code: "unauthorized" }, { status: 401 });
    if (!await isPrivateAccess(session.user.id)) return NextResponse.json({ success: false, code: "private_locked" }, { status: 403 });

    const requestedPath = new URL(req.url).searchParams.get("path") || "";
    if (isReservedPrivatePath(requestedPath)) return NextResponse.json({ success: false, code: "invalid_path" }, { status: 400 });
    const privateRoot = path.join(/*turbopackIgnore: true*/ getUserUploadPath(session.user.id), ".private");
    const target = path.resolve(/*turbopackIgnore: true*/ privateRoot, requestedPath);
    const relative = path.relative(privateRoot, target);
    if (relative.startsWith("..") || path.isAbsolute(relative)) return NextResponse.json({ success: false, code: "invalid_path" }, { status: 400 });

    try {
        await fs.mkdir(privateRoot, { recursive: true });
        const entries = await fs.readdir(target, { withFileTypes: true });
        const folders = [];
        const files = [];
        for (const entry of entries) {
            if (entry.name === ".trash") continue;
            const childPath = path.join(/*turbopackIgnore: true*/ target, entry.name);
            const childRelative = path.relative(privateRoot, childPath).replace(/\\/g, "/");
            if (entry.isDirectory()) folders.push({ name: entry.name, path: childRelative, type: "folder" });
            else files.push({ name: entry.name, path: childRelative, type: "file", size: (await fs.stat(childPath)).size });
        }
        return NextResponse.json({ success: true, path: requestedPath, folders, files });
    } catch {
        return NextResponse.json({ success: false, code: "private_directory_unreadable" }, { status: 404 });
    }
}

export async function POST(req) {
    const session = await getSession();
    if (!session?.success || !session.user?.id) return NextResponse.json({ success: false, code: "unauthorized" }, { status: 401 });
    if (!await isPrivateAccess(session.user.id)) return NextResponse.json({ success: false, code: "private_locked" }, { status: 403 });

    const privateRoot = path.join(/*turbopackIgnore: true*/ getUserUploadPath(session.user.id), ".private");
    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
        const body = await req.json();
        const action = String(body.action || "");
        const resolvePrivatePath = (requestedPath) => {
            if (isReservedPrivatePath(requestedPath)) return null;
            const target = path.resolve(/*turbopackIgnore: true*/ privateRoot, String(requestedPath || ""));
            const relative = path.relative(privateRoot, target);
            return relative.startsWith("..") || path.isAbsolute(relative) ? null : target;
        };

        if (action === "rename") {
            const oldPath = String(body.oldPath || "");
            const safeNewName = sanitizeFilename(String(body.newName || "").trim());
            const oldTarget = resolvePrivatePath(oldPath);
            if (!oldTarget || !safeNewName || safeNewName === "." || safeNewName === "..") {
                return NextResponse.json({ success: false, code: "invalid_parameters" }, { status: 400 });
            }
            const newTarget = path.resolve(/*turbopackIgnore: true*/ path.dirname(oldTarget), safeNewName);
            if (!resolvePrivatePath(path.relative(privateRoot, newTarget))) {
                return NextResponse.json({ success: false, code: "invalid_path" }, { status: 400 });
            }
            await fs.rename(oldTarget, newTarget);
            return NextResponse.json({ success: true });
        }

        if (action === "delete") {
            const paths = Array.isArray(body.paths) ? body.paths : [];
            if (!paths.length) return NextResponse.json({ success: false, code: "missing_parameters" }, { status: 400 });
            for (const requestedPath of paths) {
                const target = resolvePrivatePath(requestedPath);
                if (!target) return NextResponse.json({ success: false, code: "invalid_path" }, { status: 400 });
                await fs.rm(target, { recursive: true, force: true });
            }
            return NextResponse.json({ success: true });
        }
    }

    const formData = await req.formData();
    const action = String(formData.get("action") || "upload");
    const requestedPath = String(formData.get("path") || "");
    if (isReservedPrivatePath(requestedPath)) return NextResponse.json({ success: false, code: "invalid_path" }, { status: 400 });
    const target = path.resolve(/*turbopackIgnore: true*/ privateRoot, requestedPath);
    const relative = path.relative(privateRoot, target);
    if (relative.startsWith("..") || path.isAbsolute(relative)) return NextResponse.json({ success: false, code: "invalid_path" }, { status: 400 });

    await fs.mkdir(target, { recursive: true });

    if (action === "create_folder") {
        const name = path.basename(String(formData.get("name") || ""));
        if (!name || name === "." || name === ".." || name.includes("/")) return NextResponse.json({ success: false, message: "Invalid folder name" }, { status: 400 });
        await fs.mkdir(path.join(/*turbopackIgnore: true*/ target, name), { recursive: true });
        return NextResponse.json({ success: true });
    }

    if (action === "create_file") {
        const name = sanitizeFilename(path.basename(String(formData.get("name") || "").replace(/\\/g, "/")));
        if (!name || name === "." || name === "..") {
            return NextResponse.json({ success: false, code: "invalid_file_name", message: "Invalid file name" }, { status: 400 });
        }
        try {
            await fs.writeFile(path.join(/*turbopackIgnore: true*/ target, name), "", { flag: "wx" });
        } catch (error) {
            if (error.code === "EEXIST") {
                return NextResponse.json({ success: false, code: "item_exists", message: "An item with that name already exists" }, { status: 409 });
            }
            throw error;
        }
        return NextResponse.json({ success: true });
    }

    const files = formData.getAll("files");
    for (const file of files) {
        if (!file || typeof file === "string") continue;
        const name = path.basename(String(file.name || ""));
        if (!name || name === "." || name === "..") continue;
        const destination = path.join(/*turbopackIgnore: true*/ target, name);
        await fs.writeFile(destination, Buffer.from(await file.arrayBuffer()));
    }
    return NextResponse.json({ success: true });
}
