// maintenance/instrumentation.node.js

import { startAutoUpdateScheduler } from "@/maintenance/autoUpdater";

if (process.env.NODE_ENV === "production" && process.env.NEXT_PHASE !== "phase-production-build") {
    startAutoUpdateScheduler();
}
