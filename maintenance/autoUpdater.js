// maintenance/autoUpdater.js

import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import prisma from "@/lib/db";
import { sendAutoUpdateEmail, sendAutoUpdateFailureEmail } from "@/lib/email";
import { uploadSessionManager } from "@/lib/uploadSessionManager";

const repository = "itsmateo20/Cloud";
const checkEveryMilliseconds = 60 * 1000;
const transferPollMilliseconds = 5000;
const cooldownMilliseconds = 20 * 60 * 1000;
const resultPollMilliseconds = 10 * 1000;

function parseVersion(version) {
    const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(String(version || ""));
    if (!match) return null;
    return {
        parts: [Number(match[1]), Number(match[2]), Number(match[3])],
        prerelease: match[4] || null
    };
}

function compareVersions(leftVersion, rightVersion) {
    const left = parseVersion(leftVersion);
    const right = parseVersion(rightVersion);
    if (!left || !right) return null;

    for (let index = 0; index < left.parts.length; index++) {
        if (left.parts[index] !== right.parts[index]) return left.parts[index] > right.parts[index] ? 1 : -1;
    }

    if (left.prerelease === right.prerelease) return 0;
    if (!left.prerelease) return 1;
    if (!right.prerelease) return -1;
    return left.prerelease.localeCompare(right.prerelease, undefined, { numeric: true });
}

function getResultFilePath() {
    if (process.env.CLOUD_AUTO_UPDATE_RESULT_FILE) return process.env.CLOUD_AUTO_UPDATE_RESULT_FILE;
    const rootHash = createHash("sha256").update(process.cwd()).digest("hex").slice(0, 20);
    return path.join(/*turbopackIgnore: true*/ os.tmpdir(), `cloud-auto-update-${rootHash}.json`);
}

function getFailedReleaseFilePath() {
    return `${getResultFilePath()}.failed`;
}

async function writeUpdateResult(result) {
    const resultPath = getResultFilePath();
    const temporaryPath = `${resultPath}.${process.pid}.tmp`;
    await fs.writeFile(temporaryPath, JSON.stringify(result), "utf8");
    await fs.rename(temporaryPath, resultPath);
}

function sleep(milliseconds) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function hasActiveTransfers() {
    return Number(globalThis.__cloudActiveTransferCount) > 0 ||
        uploadSessionManager.getActiveSessionCount() > 0;
}

async function getAppSettings() {
    return prisma.appSettings.upsert({
        where: { id: 1 },
        update: {},
        create: { id: 1 }
    });
}

async function isAutoUpdateEnabled() {
    const settings = await getAppSettings();
    return settings.autoUpdateEnabled !== false;
}

async function getFirstAdminRecipient() {
    const firstAdmin = await prisma.user.findFirst({
        where: { admin: true },
        orderBy: { id: "asc" },
        select: { email: true, googleEmail: true, githubEmail: true, discordEmail: true }
    });
    return [
        firstAdmin?.email,
        firstAdmin?.googleEmail,
        firstAdmin?.githubEmail,
        firstAdmin?.discordEmail
    ].find((email) => typeof email === "string" && email.trim());
}

async function loadUpdateResult() {
    if (globalThis.__cloudAutoUpdateResultProcessing) return;
    globalThis.__cloudAutoUpdateResultProcessing = true;
    try {
        const resultPath = getResultFilePath();
        let result;
        try {
            result = JSON.parse(await fs.readFile(/*turbopackIgnore: true*/ resultPath, "utf8"));
        } catch (error) {
            if (error.code !== "ENOENT") console.error("Could not read automatic update result:", error);
            return;
        }

        if (result.status === "completed") {
            await fs.unlink(getFailedReleaseFilePath()).catch((error) => {
                if (error.code !== "ENOENT") console.error("Could not clear failed automatic update marker:", error);
            });
            try {
                const recipient = await getFirstAdminRecipient();
                if (!recipient) {
                    console.error("Automatic update completed, but the first admin has no email address.");
                } else {
                    await sendAutoUpdateEmail(recipient, {
                        version: result.version,
                        releaseUrl: result.releaseUrl,
                        publishedAt: result.publishedAt,
                        updatedAt: new Date(result.updatedAt).toLocaleString(),
                        packageManager: result.packageManager
                    });
                }
            } catch (error) {
                console.error("Automatic update completed, but the admin notification email failed:", error);
            }
            await fs.unlink(resultPath).catch((error) => {
                if (error.code !== "ENOENT") console.error("Could not remove automatic update result:", error);
            });
            return;
        }

        if (result.status === "failed") {
            globalThis.__cloudUpdateDraining = false;
            await fs.writeFile(getFailedReleaseFilePath(), JSON.stringify({ version: result.version }), "utf8")
                .catch((error) => console.error("Could not save failed automatic update marker:", error));
            console.error("Automatic update failed:", result.message);
            try {
                const recipient = await getFirstAdminRecipient();
                if (!recipient) {
                    console.error("Automatic update failed, but the first admin has no email address.");
                } else {
                    const failedAt = new Date(result.failedAt || Date.now());
                    await sendAutoUpdateFailureEmail(recipient, {
                        version: result.version,
                        message: String(result.message || "Unknown error").slice(0, 2000),
                        failedAt: Number.isNaN(failedAt.getTime()) ? new Date().toLocaleString() : failedAt.toLocaleString()
                    });
                }
            } catch (error) {
                console.error("Automatic update failed, and the admin notification email could not be sent:", error);
            }
            await fs.unlink(resultPath).catch((error) => {
                if (error.code !== "ENOENT") console.error("Could not remove automatic update result:", error);
            });
        }
    } finally {
        globalThis.__cloudAutoUpdateResultProcessing = false;
    }
}

async function checkForRelease({ force = false, allowDisabled = false, retryFailed = false } = {}) {
    const settings = await getAppSettings();
    if (settings.autoUpdateEnabled === false && !allowDisabled) return { status: "disabled" };

    const intervalDays = Number(settings.autoUpdateIntervalDays);
    if (!Number.isInteger(intervalDays) || intervalDays < 1 || intervalDays > 365) {
        throw new Error(`Invalid automatic update interval in settings: ${settings.autoUpdateIntervalDays}`);
    }

    const now = new Date();
    const lastCheckedAt = settings.autoUpdateLastCheckedAt?.getTime() || 0;
    if (!force && now.getTime() - lastCheckedAt < intervalDays * 24 * 60 * 60 * 1000) {
        return { status: "not-due" };
    }

    await prisma.appSettings.update({
        where: { id: 1 },
        data: { autoUpdateLastCheckedAt: now }
    });

    const packageJson = JSON.parse(await fs.readFile(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ process.cwd(), "package.json"), "utf8"));
    const response = await fetch(`https://api.github.com/repos/${repository}/releases/latest`, {
        headers: {
            Accept: "application/vnd.github+json",
            "User-Agent": "Cloud-Storage-Auto-Updater"
        },
        signal: AbortSignal.timeout(20_000)
    });
    if (!response.ok) throw new Error(`GitHub release check returned HTTP ${response.status}`);

    const release = await response.json();
    const comparison = compareVersions(release.tag_name, packageJson.version);
    if (comparison === null) {
        throw new Error(`Unsupported release or installed version: ${release.tag_name} / ${packageJson.version}`);
    }
    if (comparison <= 0) return { status: "up-to-date" };
    if (typeof release.tarball_url !== "string" || !release.tarball_url.startsWith(`https://api.github.com/repos/${repository}/tarball/`)) {
        throw new Error(`GitHub returned an invalid source archive URL for release ${release.tag_name}`);
    }

    if (!retryFailed) {
        try {
            const failedRelease = JSON.parse(await fs.readFile(/*turbopackIgnore: true*/ getFailedReleaseFilePath(), "utf8"));
            if (failedRelease.version === release.tag_name) {
                return { status: "previously-failed", version: release.tag_name };
            }
        } catch (error) {
            if (error.code !== "ENOENT" && !(error instanceof SyntaxError)) throw error;
        }
    }

    return {
        status: "update-available",
        version: release.tag_name,
        release,
        updatesEnabled: settings.autoUpdateEnabled !== false
    };
}

async function applyAvailableRelease(release) {
    console.log(`Automatic update ${release.tag_name} is available; waiting for file transfers and cooldown.`);
    const packageManager = process.versions.bun ? "bun" : "npm";
    if (!await waitForNoActiveTransfers()) return;

    const cooldownEnd = Date.now() + cooldownMilliseconds;
    while (Date.now() < cooldownEnd) {
        await sleep(Math.min(30_000, cooldownEnd - Date.now()));
        try {
            if (!await isAutoUpdateEnabled()) return;
        } catch (error) {
            console.error("Could not confirm automatic update settings during cooldown:", error);
            return;
        }
    }

    try {
        if (!await isAutoUpdateEnabled()) return;
    } catch (error) {
        console.error("Could not confirm automatic update settings before installation:", error);
        return;
    }

    globalThis.__cloudUpdateDraining = true;
    if (!await waitForNoActiveTransfers()) return;
    try {
        await startUpdateWorker(release, packageManager);
    } catch (error) {
        globalThis.__cloudUpdateDraining = false;
        console.error("Could not start automatic update worker:", error);
        const failure = {
            status: "failed",
            version: release.tag_name,
            message: error?.message || String(error),
            failedAt: new Date().toISOString()
        };
        try {
            await fs.writeFile(getFailedReleaseFilePath(), JSON.stringify({ version: release.tag_name }), "utf8");
            await writeUpdateResult(failure);
        } catch (recordError) {
            console.error("Could not record automatic update worker failure:", recordError);
        }
    }
}

async function runScheduledUpdateCheck(force = false) {
    if (globalThis.__cloudAutoUpdateRunning) return;
    globalThis.__cloudAutoUpdateRunning = true;
    try {
        const result = await checkForRelease({ force });
        if (result.status === "update-available") await applyAvailableRelease(result.release);
    } finally {
        globalThis.__cloudAutoUpdateRunning = false;
    }
}

export async function checkForUpdatesManually() {
    if (!globalThis.__cloudAutoUpdateSchedulerStarted) {
        return { status: "unavailable" };
    }
    if (globalThis.__cloudAutoUpdateRunning) {
        return { status: "in-progress" };
    }

    globalThis.__cloudAutoUpdateRunning = true;
    try {
        const result = await checkForRelease({ force: true, allowDisabled: true, retryFailed: true });
        if (result.status !== "update-available") return result;
        if (!result.updatesEnabled) return { status: "updates-disabled", version: result.version };

        applyAvailableRelease(result.release)
            .catch((error) => {
                globalThis.__cloudUpdateDraining = false;
                console.error("Could not start manually requested automatic update:", error);
            })
            .finally(() => {
                globalThis.__cloudAutoUpdateRunning = false;
            });
        return { status: "update-available", version: result.version };
    } catch (error) {
        globalThis.__cloudAutoUpdateRunning = false;
        throw error;
    }
}

async function waitForNoActiveTransfers() {
    while (hasActiveTransfers()) {
        try {
            if (!await isAutoUpdateEnabled()) {
                globalThis.__cloudUpdateDraining = false;
                return false;
            }
        } catch (error) {
            console.error("Could not confirm automatic update settings while waiting for transfers:", error);
            globalThis.__cloudUpdateDraining = false;
            return false;
        }
        await sleep(transferPollMilliseconds);
    }
    return true;
}

async function startUpdateWorker(release, packageManager) {
    const resultPath = getResultFilePath();
    const workerPath = path.join(/*turbopackIgnore: true*/ process.cwd(), "maintenance", "auto-update-worker.cjs");
    const worker = spawn(process.execPath, [workerPath], {
        cwd: process.cwd(),
        detached: true,
        stdio: "inherit",
        windowsHide: true,
        env: {
            ...process.env,
            CLOUD_UPDATE_APP_ROOT: process.cwd(),
            CLOUD_UPDATE_PARENT_PID: String(process.pid),
            CLOUD_UPDATE_RELEASE: JSON.stringify({
                version: release.tag_name,
                releaseUrl: release.html_url,
                publishedAt: release.published_at,
                archiveUrl: release.tarball_url
            }),
            CLOUD_UPDATE_RESULT_FILE: resultPath,
            CLOUD_UPDATE_RUNTIME: process.execPath,
            CLOUD_UPDATE_RUNTIME_ARGS: JSON.stringify(process.argv.slice(1)),
            CLOUD_UPDATE_PACKAGE_MANAGER: packageManager
        }
    });

    await new Promise((resolve, reject) => {
        worker.once("spawn", resolve);
        worker.once("error", reject);
    });
    worker.unref();
}

export function startAutoUpdateScheduler() {
    if (globalThis.__cloudAutoUpdateSchedulerStarted) return;
    globalThis.__cloudAutoUpdateSchedulerStarted = true;

    const resultPoll = setInterval(() => {
        loadUpdateResult().catch((error) => console.error("Could not process automatic update result:", error));
    }, resultPollMilliseconds);
    resultPoll.unref?.();

    const checkInterval = setInterval(() => {
        runScheduledUpdateCheck()
            .catch((error) => console.error("Automatic update check failed:", error));
    }, checkEveryMilliseconds);
    checkInterval.unref?.();
    loadUpdateResult()
        .then(() => runScheduledUpdateCheck(true))
        .catch((error) => console.error("Could not process startup update result:", error));
}
