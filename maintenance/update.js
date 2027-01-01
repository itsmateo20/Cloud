// maintenance/update.js

const { spawn } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const repository = "itsmateo20/Cloud";
const appRoot = path.resolve(/*turbopackIgnore: true*/ __dirname, "..");
require("dotenv").config({ path: path.join(/*turbopackIgnore: true*/ appRoot, ".env") });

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

function getPackageManager() {
    const userAgent = process.env.npm_config_user_agent || "";
    if (userAgent.startsWith("npm/")) return "npm";
    if (userAgent.startsWith("bun/")) return "bun";
    if (process.versions.bun || fs.existsSync(path.join(/*turbopackIgnore: true*/ appRoot, "bun.lock")) ||
        fs.existsSync(path.join(/*turbopackIgnore: true*/ appRoot, "bun.lockb"))) return "bun";
    return "npm";
}

function getHealthUrl() {
    const configuredPath = process.env.NEXT_PUBLIC_BASE_PATH || process.env.BASE_PATH || "";
    const basePath = configuredPath && configuredPath !== "/"
        ? `/${configuredPath.replace(/^\/+|\/+$/g, "")}`
        : "";
    const port = Number(process.env.PORT) || 3000;
    return `http://127.0.0.1:${port}${basePath}/api/auth/bootstrap-status`;
}

async function assertCloudIsStopped() {
    try {
        await fetch(getHealthUrl(), { signal: AbortSignal.timeout(3000) });
    } catch (error) {
        const errorCodes = [error.code, error.cause?.code, error.cause?.cause?.code];
        if (errorCodes.includes("ECONNREFUSED") || /\bECONNREFUSED\b/i.test(error.message || "")) return;
        throw new Error(`Could not confirm Cloud is stopped: ${error.message}`);
    }
    throw new Error("Cloud is responding locally. Stop the server before running the offline update.");
}

async function getLatestRelease() {
    const response = await fetch(`https://api.github.com/repos/${repository}/releases/latest`, {
        headers: {
            Accept: "application/vnd.github+json",
            "User-Agent": "Cloud-Storage-Manual-Updater"
        },
        signal: AbortSignal.timeout(20_000)
    });
    if (!response.ok) throw new Error(`GitHub release check returned HTTP ${response.status}`);
    const release = await response.json();
    const archivePrefix = `https://api.github.com/repos/${repository}/tarball/`;
    if (typeof release.tag_name !== "string" || typeof release.tarball_url !== "string" ||
        !release.tarball_url.startsWith(archivePrefix)) {
        throw new Error("GitHub returned invalid release information.");
    }
    return release;
}

function runWorker(release, packageManager, resultPath) {
    const workerPath = path.join(/*turbopackIgnore: true*/ __dirname, "auto-update-worker.cjs");
    const runtime = packageManager === "bun" ? "bun" : process.execPath;
    const env = {
        ...process.env,
        CLOUD_UPDATE_APP_ROOT: appRoot,
        CLOUD_UPDATE_MODE: "offline",
        CLOUD_UPDATE_RELEASE: JSON.stringify({
            version: release.tag_name,
            releaseUrl: release.html_url,
            publishedAt: release.published_at,
            archiveUrl: release.tarball_url
        }),
        CLOUD_UPDATE_RESULT_FILE: resultPath,
        CLOUD_UPDATE_RUNTIME: runtime,
        CLOUD_UPDATE_RUNTIME_ARGS: "[]",
        CLOUD_UPDATE_PACKAGE_MANAGER: packageManager
    };

    return new Promise((resolve, reject) => {
        const worker = spawn(process.execPath, [workerPath], {
            cwd: appRoot,
            env,
            stdio: "inherit",
            windowsHide: true
        });
        worker.once("error", reject);
        worker.once("close", (code, signal) => {
            if (code === 0) resolve();
            else reject(new Error(`Offline update worker exited with ${signal || `code ${code}`}`));
        });
    });
}

async function main() {
    const packageJson = JSON.parse(fs.readFileSync(path.join(/*turbopackIgnore: true*/ appRoot, "package.json"), "utf8"));
    if (packageJson.name !== "cloud") throw new Error("This directory does not contain the Cloud application.");
    await assertCloudIsStopped();

    const release = await getLatestRelease();
    const comparison = compareVersions(release.tag_name, packageJson.version);
    if (comparison === null) {
        throw new Error(`Unsupported release or installed version: ${release.tag_name} / ${packageJson.version}`);
    }
    if (comparison <= 0) {
        console.log(`Cloud is already up to date (${packageJson.version}).`);
        return;
    }

    const rootHash = createHash("sha256").update(appRoot).digest("hex").slice(0, 20);
    const resultPath = path.join(/*turbopackIgnore: true*/ os.tmpdir(), `cloud-auto-update-${rootHash}.json`);
    const packageManager = getPackageManager();
    console.log(`Updating Cloud to ${release.tag_name} with ${packageManager}.`);
    await runWorker(release, packageManager, resultPath);
    console.log(`Cloud ${release.tag_name} was updated, dependencies installed, database synchronized, and build completed.`);
    console.log("Start Cloud normally to verify the updated server.");
}

main().catch((error) => {
    console.error("Cloud update failed:", error?.message || error);
    process.exitCode = 1;
});
