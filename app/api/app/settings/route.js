import { NextResponse } from "next/server";
import prisma from "@/lib/db";

export async function GET() {
    try {
        const settings = await prisma.appSettings.findUnique({
            where: { id: 1 },
            select: { defaultLanguage: true }
        });

        return NextResponse.json({
            success: true,
            settings: { defaultLanguage: settings?.defaultLanguage || "en_UK" }
        });
    } catch {
        return NextResponse.json({ success: false, message: "Failed to fetch app settings" }, { status: 500 });
    }
}
