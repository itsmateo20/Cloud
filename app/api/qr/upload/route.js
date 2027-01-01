// app/api/qr/upload/route.js

import { NextResponse } from 'next/server';
import { access, mkdir, writeFile } from 'fs/promises';
import path from 'path';
import prisma from '@/lib/db';
import { ensureUserUploadPath, resolvePathWithinBase } from '@/lib/paths';
import { deleteQrTokenById, findQrTokenByToken } from '@/lib/qrTokens';

export async function POST(request) {
    try {
        const formData = await request.formData();
        const files = formData.getAll('files');
        const token = formData.get('token');
        const targetPath = formData.get('targetPath');

        if (!token) {
            return NextResponse.json({
                success: false,
                message: 'No token provided'
            }, { status: 400 });
        }

        const qrToken = await findQrTokenByToken(token);

        if (!qrToken) {
            return NextResponse.json({
                success: false,
                message: 'Invalid token'
            }, { status: 400 });
        }

        if (new Date() > qrToken.expiresAt) {
            await deleteQrTokenById(qrToken.id);
            return NextResponse.json({
                success: false,
                message: 'Token expired'
            }, { status: 400 });
        }

        if (qrToken.type !== 'upload') {
            return NextResponse.json({
                success: false,
                message: 'Invalid token type'
            }, { status: 400 });
        }

        const data = JSON.parse(qrToken.data);
        const { userId } = data;

        if (!userId) {
            return NextResponse.json({
                success: false,
                message: 'Invalid token data: missing user information'
            }, { status: 400 });
        }

        if (data.mode === 'sharedAccess') {
            const ownerRoot = await ensureUserUploadPath(data.ownerId);
            if (!ownerRoot.success) {
                return NextResponse.json({ success: false, message: 'Failed to access shared folder' }, { status: 500 });
            }
            const source = resolvePathWithinBase(ownerRoot.path, data.folderPath);
            const target = resolvePathWithinBase(source.resolvedPath, data.targetPath || '');
            if (!source.isInside || !target.isInside) {
                return NextResponse.json({ success: false, message: 'Invalid shared folder target' }, { status: 400 });
            }
            await mkdir(target.resolvedPath, { recursive: true });
            const uploadedFiles = [];
            for (const file of files) {
                const bytes = await file.arrayBuffer();
                const buffer = Buffer.from(bytes);
                const originalName = path.basename(file.name || 'upload');
                let fileName = originalName;
                let filePath = path.join(/*turbopackIgnore: true*/ target.resolvedPath, fileName);
                let counter = 1;
                while (true) {
                    try {
                        await access(filePath);
                        const ext = path.extname(originalName);
                        const baseName = path.basename(originalName, ext);
                        fileName = `${baseName} (${counter})${ext}`;
                        filePath = path.join(/*turbopackIgnore: true*/ target.resolvedPath, fileName);
                        counter++;
                    } catch {
                        break;
                    }
                }
                await writeFile(filePath, buffer);
                uploadedFiles.push({ name: fileName, size: buffer.length });
            }
            try {
                global.io?.to(`user:${data.ownerId}`).emit('file-updated', { userId: data.ownerId, action: 'upload', path: data.targetPath || '' });
            } catch { }
            return NextResponse.json({
                success: true,
                message: `Successfully uploaded ${uploadedFiles.length} file(s)`,
                files: uploadedFiles
            });
        }

        if (!files || files.length === 0) {
            return NextResponse.json({
                success: false,
                message: 'No files provided'
            }, { status: 400 });
        }

        const pathResult = await ensureUserUploadPath(userId);
        if (!pathResult.success) {
            return NextResponse.json({
                success: false,
                message: `Failed to create upload directory: ${pathResult.error}`
            }, { status: 500 });
        }

        const uploadDirResult = resolvePathWithinBase(pathResult.path, targetPath || '');
        if (!uploadDirResult.isInside) {
            return NextResponse.json({
                success: false,
                message: 'Invalid target path'
            }, { status: 400 });
        }

        const uploadDir = uploadDirResult.resolvedPath;
        try {
            await mkdir(uploadDir, { recursive: true });
        } catch (error) {
        }

        const uploadedFiles = [];

        for (const file of files) {
            const bytes = await file.arrayBuffer();
            const buffer = Buffer.from(bytes);

            const timestamp = Date.now();
            const originalName = file.name;
            const ext = originalName.includes('.') ? originalName.substring(originalName.lastIndexOf('.')) : '';
            const baseName = originalName.includes('.') ? originalName.substring(0, originalName.lastIndexOf('.')) : originalName;

            let fileName = originalName;
            let filePath = path.join(/*turbopackIgnore: true*/ uploadDir, fileName);
            let counter = 1;

            while (true) {
                try {
                    await access(filePath);
                    fileName = `${baseName} (${counter})${ext}`;
                    filePath = path.join(/*turbopackIgnore: true*/ uploadDir, fileName);
                    counter++;
                } catch {
                    break;
                }
            }

            await writeFile(filePath, buffer);

            const relativePath = path.posix.join(uploadDirResult.relativePath || '', fileName);

            try {
                await prisma.file.create({
                    data: {
                        name: fileName,
                        path: relativePath,
                        size: BigInt(buffer.length),
                        ownerId: userId,
                        createdAt: new Date(),
                        updatedAt: new Date()
                    }
                });
            } catch (dbError) {

            }

            uploadedFiles.push({
                name: fileName,
                size: buffer.length,
                path: relativePath
            });
        }

        try {
            if (global.io) {
                global.io.emit('fileUploadedViaQR', {
                    userId: userId,
                    path: targetPath || '',
                    files: uploadedFiles
                });

            }
        } catch (socketError) {

        }

        return NextResponse.json({
            success: true,
            message: `Successfully uploaded ${uploadedFiles.length} file(s)`,
            files: uploadedFiles
        });

    } catch (error) {

        return NextResponse.json({
            success: false,
            message: 'Failed to upload files'
        }, { status: 500 });
    }
}
