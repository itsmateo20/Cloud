import { NextResponse } from "next/server";
import { ensureAdminSession } from "@/lib/adminAuth";
import { getSession } from "@/lib/session";
import { checkForUpdatesManually } from "@/maintenance/autoUpdater";

export const runtime = "nodejs";

export async function POST() {
    const check = await ensureAdminSession(await getSession());
    if (!check.success) return NextResponse.json(check.response, { status: check.status });
    if (process.env.NODE_ENV !== "production") {
        return NextResponse.json({
            success: false,
            code: "auto_update_production_only",
            message: "Update checks are only available in production."
        }, { status: 409 });
    }

    try {
        const result = await checkForUpdatesManually();
        if (result.status === "unavailable") {
            return NextResponse.json({
                success: false,
                code: "auto_update_unavailable",
                message: "The automatic update service is not available."
            }, { status: 503 });
        }
        return NextResponse.json({ success: true, ...result });
    } catch (error) {
        console.error("Manual update check failed:", error);
        return NextResponse.json({
            success: false,
            code: "auto_update_check_failed",
            message: error?.message || "Failed to check for updates."
        }, { status: 502 });
    }
}
