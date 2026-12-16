// app/api/user/favourites/route.js

import { getSession } from "@/lib/session";
import prisma from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
    const session = await getSession();
    if (!session) return NextResponse.json({ success: false }, { status: 401 });

    const favoriteFiles = await prisma.user.findUnique({
        where: { id: session.user.id },
        include: { favouritedFiles: true, favouritedFolders: true }
    });
    const validFiles = [];
    const validFolders = [];
    const orphanedFileIds = [];
    const orphanedFolderIds = [];
    for (const file of favoriteFiles.favouritedFiles) {
        try {
            validFiles.push(file);
        } catch (error) {
            orphanedFileIds.push(file.id);
        }
    }
    for (const folder of favoriteFiles.favouritedFolders) {
        try {
            validFolders.push(folder);
        } catch (error) {
            orphanedFolderIds.push(folder.id);
        }
    }
    if (orphanedFileIds.length > 0) {
        await prisma.user.update({
            where: { id: session.user.id },
            data: {
                favouritedFiles: {
                    disconnect: orphanedFileIds.map(id => ({ id }))
                }
            }
        });
    }

    if (orphanedFolderIds.length > 0) {
        await prisma.user.update({
            where: { id: session.user.id },
            data: {
                favouritedFolders: {
                    disconnect: orphanedFolderIds.map(id => ({ id }))
                }
            }
        });
    }

    return NextResponse.json({
        success: true,
        files: validFiles.map(file => ({
            ...file,
            type: 'file',
            size: file.size ? file.size.toString() : null
        })),
        folders: validFolders.map(folder => ({
            ...folder,
            type: 'folder'
        }))
    }, { status: 200 });
}

export async function POST(req) {
    const session = await getSession();
    if (!session) return NextResponse.json({ success: false }, { status: 401 });

    const body = await req.json();
    if (body.items && body.action) {
        const { items, action } = body;

        if (action === "add") {
            for (const item of items) {
                if (item.isFolder) {
                    const folder = await prisma.folder.findFirst({
                        where: {
                            path: item.path,
                            ownerId: session.user.id
                        }
                    });

                    if (folder) {
                        await prisma.user.update({
                            where: { id: session.user.id },
                            data: { favouritedFolders: { connect: { id: folder.id } } }
                        });
                    }
                } else {
                    const file = await prisma.file.findFirst({
                        where: {
                            path: item.path,
                            ownerId: session.user.id
                        }
                    });

                    if (file) {
                        await prisma.user.update({
                            where: { id: session.user.id },
                            data: { favouritedFiles: { connect: { id: file.id } } }
                        });
                    }
                }
            }
            try {
                const room = `user:${session.user.id}`;
                global.io?.to(room).emit('favourites-updated', { userId: session.user.id });
            } catch { }
        } else if (action === "remove") {
            for (const item of items) {
                if (item.isFolder) {
                    let folder = await prisma.folder.findFirst({
                        where: {
                            path: item.path,
                            ownerId: session.user.id
                        }
                    });
                    if (!folder) {
                        folder = await prisma.folder.findFirst({
                            where: {
                                name: item.name,
                                ownerId: session.user.id
                            }
                        });
                    }

                    if (folder) {
                        await prisma.user.update({
                            where: { id: session.user.id },
                            data: { favouritedFolders: { disconnect: { id: folder.id } } }
                        });
                    } else {
                        const userWithFavourites = await prisma.user.findUnique({
                            where: { id: session.user.id },
                            include: { favouritedFolders: true }
                        });

                        const folderToRemove = userWithFavourites.favouritedFolders.find(f =>
                            f.name === item.name || f.path === item.path
                        );

                        if (folderToRemove) {
                            await prisma.user.update({
                                where: { id: session.user.id },
                                data: { favouritedFolders: { disconnect: { id: folderToRemove.id } } }
                            });
                        }
                    }
                } else {
                    let file = await prisma.file.findFirst({
                        where: {
                            path: item.path,
                            ownerId: session.user.id
                        }
                    });
                    if (!file) {
                        file = await prisma.file.findFirst({
                            where: {
                                name: item.name,
                                ownerId: session.user.id
                            }
                        });
                    }

                    if (file) {
                        await prisma.user.update({
                            where: { id: session.user.id },
                            data: { favouritedFiles: { disconnect: { id: file.id } } }
                        });
                    } else {
                        const userWithFavourites = await prisma.user.findUnique({
                            where: { id: session.user.id },
                            include: { favouritedFiles: true }
                        });

                        const fileToRemove = userWithFavourites.favouritedFiles.find(f =>
                            f.name === item.name || f.path === item.path
                        );

                        if (fileToRemove) {
                            await prisma.user.update({
                                where: { id: session.user.id },
                                data: { favouritedFiles: { disconnect: { id: fileToRemove.id } } }
                            });
                        }
                    }
                }
            }
            try {
                const room = `user:${session.user.id}`;
                global.io?.to(room).emit('favourites-updated', { userId: session.user.id });
            } catch { }
        } else if (action === "update-path") {
            for (const item of items) {
                if (item.isFolder) {
                    const folder = await prisma.folder.findFirst({
                        where: {
                            path: item.oldPath,
                            ownerId: session.user.id
                        }
                    });

                    if (folder) {
                        await prisma.folder.update({
                            where: { id: folder.id },
                            data: {
                                path: item.newPath,
                                name: item.newName
                            }
                        });
                    }
                } else {
                    const file = await prisma.file.findFirst({
                        where: {
                            path: item.oldPath,
                            ownerId: session.user.id
                        }
                    });

                    if (file) {
                        await prisma.file.update({
                            where: { id: file.id },
                            data: {
                                path: item.newPath,
                                name: item.newName
                            }
                        });
                    }
                }
            }
            try {
                const room = `user:${session.user.id}`;
                global.io?.to(room).emit('favourites-updated', { userId: session.user.id });
            } catch { }
        } else if (action === "cleanup-orphaned") {
            const allFavoriteFiles = await prisma.user.findUnique({
                where: { id: session.user.id },
                include: { favouritedFiles: true, favouritedFolders: true }
            });

            const orphanedFileIds = [];
            const orphanedFolderIds = [];
            for (const file of allFavoriteFiles.favouritedFiles) {
                const exists = await prisma.file.findFirst({
                    where: {
                        id: file.id,
                        ownerId: session.user.id
                    }
                });

                if (!exists) {
                    orphanedFileIds.push(file.id);
                }
            }
            for (const folder of allFavoriteFiles.favouritedFolders) {
                const exists = await prisma.folder.findFirst({
                    where: {
                        id: folder.id,
                        ownerId: session.user.id
                    }
                });

                if (!exists) {
                    orphanedFolderIds.push(folder.id);
                }
            }
            if (orphanedFileIds.length > 0) {
                await prisma.user.update({
                    where: { id: session.user.id },
                    data: {
                        favouritedFiles: {
                            disconnect: orphanedFileIds.map(id => ({ id }))
                        }
                    }
                });
            }

            if (orphanedFolderIds.length > 0) {
                await prisma.user.update({
                    where: { id: session.user.id },
                    data: {
                        favouritedFolders: {
                            disconnect: orphanedFolderIds.map(id => ({ id }))
                        }
                    }
                });
            }

            return NextResponse.json({
                success: true,
                cleaned: orphanedFileIds.length + orphanedFolderIds.length,
                message: `Removed ${orphanedFileIds.length + orphanedFolderIds.length} orphaned favourites`
            }, { status: 200 });
        }

        return NextResponse.json({ success: true }, { status: 200 });
    }
    else {
        const { fileId, folderId, action } = body;
        if ((!fileId && !folderId) || !action)
            return NextResponse.json({ success: false, error: "Invalid request" }, { status: 400 });

        if (action === "add") {
            if (fileId) {
                await prisma.user.update({
                    where: { id: session.user.id },
                    data: { favouritedFiles: { connect: { id: fileId } } }
                });
            } else {
                await prisma.user.update({
                    where: { id: session.user.id },
                    data: { favouritedFolders: { connect: { id: folderId } } }
                });
            }
        } else if (action === "remove") {
            if (fileId) {
                await prisma.user.update({
                    where: { id: session.user.id },
                    data: { favouritedFiles: { disconnect: { id: fileId } } }
                });
            } else {
                await prisma.user.update({
                    where: { id: session.user.id },
                    data: { favouritedFolders: { disconnect: { id: folderId } } }
                });
            }
        }

        try {
            const room = `user:${session.user.id}`;
            global.io?.to(room).emit('favourites-updated', { userId: session.user.id });
        } catch { }
        return NextResponse.json({ success: true }, { status: 200 });
    }
}