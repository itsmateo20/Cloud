const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");

const maximumArchiveBytes = 150 * 1024 * 1024;
const parentExitTimeoutMilliseconds = 90_000;
const appReadyTimeoutMilliseconds = 180_000;

function sleep(milliseconds) {
    return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function exists(targetPath) {
    return fs.access(targetPath).then(() => true, (error) => {
        if (error.code === "ENOENT") return false;
        throw error;
    });
}

function resolveInside(root, relativePath) {
    const target = path.resolve(/*turbopackIgnore: true*/ root, relativePath);
    const relative = path.relative(root, target);
    if (!relative || relative.startsWith(`..${path.sep}`) || relative === ".." || path.isAbsolute(relative)) {
        throw new Error(`Release contains an invalid path: ${relativePath}`);
    }
    return target;
}

function shouldSkip(relativePath) {
    const normalized = relativePath.replace(/\\/g, "/");
    const segments = normalized.split("/");
    if (segments.some((segment) => [".git", ".next", ".vscode", "out", "node_modules", "uploads"].includes(segment))) return true;
    if (normalized === "package-lock.json" || normalized === "npm-shrinkwrap.json" ||
        normalized === "bun.lock" || normalized === "bun.lockb" || normalized === "yarn.lock") return true;
    if (normalized === "prisma/generated" || normalized.startsWith("prisma/generated/")) return true;
    if (normalized === "prisma/migrations" || normalized.startsWith("prisma/migrations/")) return true;
    if (/^prisma\/database\./i.test(normalized)) return true;
    if (segments.some((segment) => segment.startsWith(".env") && segment !== ".env.example")) return true;
    return false;
}

function run(command, args, options = {}) {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, {
            cwd: options.cwd,
            env: options.env || process.env,
            stdio: options.stdio || "ignore",
            shell: options.shell === true,
            windowsHide: true
        });
        child.once("error", reject);
        child.once("close", (code, signal) => {
            if (code === 0) resolve();
            else reject(new Error(`${command} ${args.join(" ")} exited with ${signal || `code ${code}`}`));
        });
    });
}

async function downloadArchive(url, targetPath) {
    const response = await fetch(url, {
        headers: {
            Accept: "application/vnd.github+json",
            "User-Agent": "Cloud-Storage-Auto-Updater"
        },
        signal: AbortSignal.timeout(120_000)
    });
    if (!response.ok) throw new Error(`GitHub source archive returned HTTP ${response.status}`);

    const contentLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > maximumArchiveBytes) {
        throw new Error(`Release archive exceeds the ${maximumArchiveBytes} byte safety limit`);
    }

    const archive = Buffer.from(await response.arrayBuffer());
    if (!archive.length || archive.length > maximumArchiveBytes) {
        throw new Error(`Release archive is empty or exceeds the ${maximumArchiveBytes} byte safety limit`);
    }
    await fs.writeFile(targetPath, archive, { flag: "wx" });
}

async function collectReleaseFiles(sourceRoot, relativeDirectory = "") {
    const files = [];
    const entries = await fs.readdir(path.join(/*turbopackIgnore: true*/ sourceRoot, relativeDirectory), { withFileTypes: true });
    for (const entry of entries) {
        const relativePath = path.join(/*turbopackIgnore: true*/ relativeDirectory, entry.name);
        if (shouldSkip(relativePath)) continue;
        const sourcePath = path.join(/*turbopackIgnore: true*/ sourceRoot, relativePath);
        if (entry.isDirectory()) {
            files.push(...await collectReleaseFiles(sourceRoot, relativePath));
        } else if (entry.isFile()) {
            files.push({ sourcePath, relativePath });
        } else if (entry.isSymbolicLink()) {
            throw new Error(`Release contains an unsupported symbolic link: ${relativePath}`);
        }
    }
    return files;
}

async function collectTargetFiles(targetRoot, relativeDirectory = "") {
    const files = [];
    const currentDirectory = path.join(/*turbopackIgnore: true*/ targetRoot, relativeDirectory);
    let entries;
    try {
        entries = await fs.readdir(currentDirectory, { withFileTypes: true });
    } catch (error) {
        if (error.code === "ENOENT") return files;
        throw error;
    }

    for (const entry of entries) {
        const relativePath = path.join(/*turbopackIgnore: true*/ relativeDirectory, entry.name);
        if (shouldSkip(relativePath)) continue;
        if (entry.isDirectory()) {
            files.push(...await collectTargetFiles(targetRoot, relativePath));
        } else if (entry.isFile()) {
            files.push({ targetPath: path.join(/*turbopackIgnore: true*/ targetRoot, relativePath), relativePath });
        }
    }
    return files;
}

async function removeStaleReleaseFiles(appRoot, releaseFiles, backupRoot, state) {
    const releasePaths = new Set(releaseFiles.map((file) => file.relativePath.replace(/\\/g, "/")));
    const topLevelDirectories = new Set();
    for (const file of releaseFiles) {
        const firstSegment = file.relativePath.replace(/\\/g, "/").split("/")[0];
        if (file.relativePath.includes(path.sep)) topLevelDirectories.add(firstSegment);
    }

    for (const directory of topLevelDirectories) {
        if (directory === "prisma" || shouldSkip(directory)) continue;
        const targetDirectory = path.join(/*turbopackIgnore: true*/ appRoot, directory);
        if (!await exists(targetDirectory)) continue;
        const targetStat = await fs.lstat(targetDirectory);
        if (!targetStat.isDirectory()) continue;
        for (const file of await collectTargetFiles(appRoot, directory)) {
            const normalizedPath = file.relativePath.replace(/\\/g, "/");
            if (releasePaths.has(normalizedPath) || shouldSkip(normalizedPath)) continue;
            const backupPath = path.join(/*turbopackIgnore: true*/ backupRoot, "stale", file.relativePath);
            await fs.mkdir(path.dirname(backupPath), { recursive: true });
            await fs.copyFile(file.targetPath, backupPath);
            state.deletedFiles.push({ targetPath: file.targetPath, backupPath });
            await fs.unlink(file.targetPath);
        }
    }
}

async function writeResult(resultPath, result) {
    const temporaryPath = `${resultPath}.${process.pid}.tmp`;
    await fs.writeFile(temporaryPath, JSON.stringify(result), "utf8");
    await fs.rename(temporaryPath, resultPath);
}

async function pidIsRunning(pid) {
    try {
        process.kill(pid, 0);
        return true;
    } catch (error) {
        if (error.code === "ESRCH") return false;
        if (process.platform === "win32" && error.code === "EPERM") return true;
        throw error;
    }
}

async function acquireUpdateLock(lockPath) {
    try {
        const handle = await fs.open(lockPath, "wx");
        await handle.writeFile(String(process.pid));
        return handle;
    } catch (error) {
        if (error.code !== "EEXIST") throw error;
        const lockedPid = Number(await fs.readFile(/*turbopackIgnore: true*/ lockPath, "utf8").catch(() => ""));
        if (!Number.isInteger(lockedPid) || lockedPid <= 0 || await pidIsRunning(lockedPid)) {
            throw new Error("Another automatic update worker is already running");
        }
        await fs.unlink(lockPath);
        const handle = await fs.open(lockPath, "wx");
        await handle.writeFile(String(process.pid));
        return handle;
    }
}

async function waitForParentExit(parentPid) {
    const deadline = Date.now() + parentExitTimeoutMilliseconds;
    while (Date.now() < deadline) {
        if (!await pidIsRunning(parentPid)) return;
        await sleep(500);
    }
    throw new Error(`Cloud process ${parentPid} did not shut down after SIGTERM`);
}

function getHealthUrl() {
    const configuredPath = process.env.NEXT_PUBLIC_BASE_PATH || process.env.BASE_PATH || "";
    const basePath = configuredPath && configuredPath !== "/"
        ? `/${configuredPath.replace(/^\/+|\/+$/g, "")}`
        : "";
    const port = Number(process.env.PORT) || 3000;
    return `http://127.0.0.1:${port}${basePath}/api/auth/bootstrap-status`;
}

async function waitForAppReady(child, healthUrl) {
    const deadline = Date.now() + appReadyTimeoutMilliseconds;
    while (Date.now() < deadline) {
        if (child && child.exitCode !== null) {
            return { ready: false, message: `App process exited with code ${child.exitCode}` };
        }
        try {
            const response = await fetch(healthUrl, { signal: AbortSignal.timeout(3000) });
            if (response.ok) return { ready: true };
        } catch { }
        await sleep(1000);
    }
    return { ready: false, message: `App did not become ready within ${appReadyTimeoutMilliseconds / 1000} seconds` };
}

async function stopChild(child) {
    if (!child?.pid || child.exitCode !== null) return;
    try {
        child.kill("SIGTERM");
    } catch (error) {
        if (error.code !== "ESRCH") throw error;
    }
    const deadline = Date.now() + 30_000;
    while (child.exitCode === null && Date.now() < deadline) await sleep(250);
    if (child.exitCode === null) {
        try {
            child.kill("SIGKILL");
        } catch (error) {
            if (error.code !== "ESRCH") throw error;
        }
    }
}

function startApp(runtime, runtimeArgs, appRoot, env) {
    const child = spawn(runtime, runtimeArgs, {
        cwd: appRoot,
        env,
        detached: true,
        stdio: ["ignore", "inherit", "inherit"],
        windowsHide: true
    });
    child.unref();
    child.once("error", (error) => {
        console.error("Could not start updated Cloud process:", error);
    });
    return child;
}

async function installRelease({
    appRoot,
    stageRoot,
    sourceRoot,
    runtime,
    runtimeArgs,
    packageManager,
    manualUpdate,
    release,
    resultPath,
    state
}) {
    const backupRoot = path.join(/*turbopackIgnore: true*/ stageRoot, "backup");
    const packageEnv = { ...process.env, CLOUD_SETUP_PACKAGE_MANAGER: packageManager };
    packageEnv.DATABASE_URL ||= "file:./prisma/database.sqlite";
    const runtimeBackupPaths = ["node_modules", ".next", "prisma/generated"];
    const lockfiles = ["package-lock.json", "npm-shrinkwrap.json", "bun.lock", "bun.lockb", "yarn.lock"];
    const healthUrl = getHealthUrl();
    let updatedApp;

    await fs.mkdir(backupRoot, { recursive: true });
    const files = await collectReleaseFiles(sourceRoot);
    if (!files.some((file) => file.relativePath === "package.json")) {
        throw new Error("Release archive does not contain package.json");
    }

    const releasePackage = JSON.parse(await fs.readFile(/*turbopackIgnore: true*/ path.join(/*turbopackIgnore: true*/ sourceRoot, "package.json"), "utf8"));
    if (releasePackage.name !== "cloud" || releasePackage.version !== release.version.replace(/^v/, "")) {
        throw new Error(`Release tag ${release.version} does not match package version ${releasePackage.version}`);
    }

    await removeStaleReleaseFiles(appRoot, files, backupRoot, state);

    for (const file of files) {
        const targetPath = resolveInside(appRoot, file.relativePath);
        const backupPath = path.join(/*turbopackIgnore: true*/ backupRoot, "source", file.relativePath);
        let targetExists = await exists(targetPath);
        if (targetExists) {
            const targetStat = await fs.lstat(targetPath);
            if (targetStat.isDirectory()) throw new Error(`Cannot replace release file over directory: ${file.relativePath}`);
            await fs.mkdir(path.dirname(backupPath), { recursive: true });
            await fs.copyFile(targetPath, backupPath);
        }
        state.changes.push({ targetPath, backupPath: targetExists ? backupPath : null });
        await fs.mkdir(path.dirname(targetPath), { recursive: true });
        await fs.copyFile(file.sourcePath, targetPath);
    }

    for (const relativePath of runtimeBackupPaths) {
        const targetPath = path.join(/*turbopackIgnore: true*/ appRoot, relativePath);
        const backupPath = path.join(
            path.dirname(targetPath),
            `.cloud-auto-update-${path.basename(stageRoot)}-${path.basename(targetPath)}`
        );
        const targetExists = await exists(targetPath);
        if (targetExists) {
            await fs.mkdir(path.dirname(backupPath), { recursive: true });
            await fs.rename(targetPath, backupPath);
        }
        state.movedPaths.push({ targetPath, backupPath, existed: targetExists });
    }

    for (const relativePath of lockfiles) {
        const targetPath = path.join(/*turbopackIgnore: true*/ appRoot, relativePath);
        const backupPath = path.join(/*turbopackIgnore: true*/ backupRoot, "lockfiles", relativePath);
        const targetExists = await exists(targetPath);
        if (targetExists) {
            await fs.mkdir(path.dirname(backupPath), { recursive: true });
            await fs.copyFile(targetPath, backupPath);
        }
        state.lockfileBackups.push({ targetPath, backupPath: targetExists ? backupPath : null });
    }

    await writeResult(resultPath, { status: "installing", version: release.version });
    if (packageManager === "bun") {
        await run(runtime, ["install"], { cwd: appRoot, env: packageEnv, stdio: "inherit" });
    } else {
        await run("npm", ["install", "--include=dev"], {
            cwd: appRoot,
            env: packageEnv,
            shell: process.platform === "win32",
            stdio: "inherit"
        });
    }

    const prismaRunner = packageManager === "bun" ? runtime : "npx";
    const prismaPrefix = packageManager === "bun" ? ["x"] : [];
    const prismaOptions = {
        cwd: appRoot,
        env: packageEnv,
        shell: packageManager === "npm" && process.platform === "win32",
        stdio: "inherit"
    };
    console.log(`Updating the database with ${packageManager === "bun" ? "bun x" : "npx"}...`);
    await run(prismaRunner, [...prismaPrefix, "prisma", "db", "push"], prismaOptions);
    await run(prismaRunner, [...prismaPrefix, "prisma", "generate"], prismaOptions);
    if (packageManager === "bun") {
        await run(runtime, ["run", "build"], { cwd: appRoot, env: packageEnv, stdio: "inherit" });
    } else {
        await run("npm", ["run", "build"], {
            cwd: appRoot,
            env: packageEnv,
            shell: process.platform === "win32",
            stdio: "inherit"
        });
    }

    if (manualUpdate) {
        await fs.unlink(resultPath).catch((error) => {
            if (error.code !== "ENOENT") console.error("Could not remove manual update result:", error);
        });
        await fs.unlink(`${resultPath}.failed`).catch((error) => {
            if (error.code !== "ENOENT") console.error("Could not clear previous failed update marker:", error);
        });
        return { updatedApp: null };
    }

    const appEnv = {
        ...process.env,
        CLOUD_AUTO_UPDATE_RESULT_FILE: resultPath
    };
    updatedApp = await startApp(runtime, runtimeArgs, appRoot, appEnv);
    state.updatedApp = updatedApp;
    const readiness = await waitForAppReady(updatedApp, healthUrl);
    if (!readiness.ready) throw new Error(readiness.message);

    await writeResult(resultPath, {
        status: "completed",
        version: release.version,
        releaseUrl: release.releaseUrl,
        publishedAt: release.publishedAt ? new Date(release.publishedAt).toLocaleString() : "Unknown",
        updatedAt: new Date().toISOString(),
        packageManager
    });
    return { updatedApp };
}

async function rollback(state) {
    for (const deletedFile of state.deletedFiles.reverse()) {
        await fs.mkdir(path.dirname(deletedFile.targetPath), { recursive: true });
        await fs.copyFile(deletedFile.backupPath, deletedFile.targetPath);
    }
    for (const change of state.changes.reverse()) {
        await fs.rm(change.targetPath, { recursive: true, force: true });
        if (change.backupPath) {
            await fs.mkdir(path.dirname(change.targetPath), { recursive: true });
            await fs.copyFile(change.backupPath, change.targetPath);
        }
    }
    for (const movedPath of state.movedPaths.reverse()) {
        await fs.rm(movedPath.targetPath, { recursive: true, force: true });
        if (movedPath.existed) {
            await fs.mkdir(path.dirname(movedPath.targetPath), { recursive: true });
            await fs.rename(movedPath.backupPath, movedPath.targetPath);
        }
    }
    for (const backup of state.lockfileBackups) {
        await fs.rm(backup.targetPath, { force: true });
        if (backup.backupPath) await fs.copyFile(backup.backupPath, backup.targetPath);
    }
}

async function main() {
    const appRoot = path.resolve(/*turbopackIgnore: true*/ process.env.CLOUD_UPDATE_APP_ROOT || process.cwd());
    const parentPid = Number(process.env.CLOUD_UPDATE_PARENT_PID);
    const runtime = process.env.CLOUD_UPDATE_RUNTIME;
    const runtimeArgs = JSON.parse(process.env.CLOUD_UPDATE_RUNTIME_ARGS || "[]");
    const release = JSON.parse(process.env.CLOUD_UPDATE_RELEASE || "{}");
    const packageManager = process.env.CLOUD_UPDATE_PACKAGE_MANAGER;
    const resultPath = process.env.CLOUD_UPDATE_RESULT_FILE;
    const manualUpdate = process.env.CLOUD_UPDATE_MODE === "manual";

    if ((!manualUpdate && (!Number.isInteger(parentPid) || parentPid <= 0)) || !runtime || !resultPath ||
        !["bun", "npm"].includes(packageManager) || typeof release.archiveUrl !== "string") {
        throw new Error("Automatic update worker received invalid startup parameters");
    }
    const archiveUrl = new URL(release.archiveUrl);
    if (archiveUrl.protocol !== "https:" || archiveUrl.hostname !== "api.github.com" ||
        archiveUrl.pathname !== `/repos/itsmateo20/Cloud/tarball/${encodeURIComponent(release.version)}`) {
        throw new Error("Automatic update worker received an untrusted source archive URL");
    }

    const rootHash = crypto.createHash("sha256").update(appRoot).digest("hex").slice(0, 20);
    const lockPath = path.join(/*turbopackIgnore: true*/ os.tmpdir(), `cloud-auto-update-${rootHash}.lock`);
    const stageRoot = await fs.mkdtemp(path.join(/*turbopackIgnore: true*/ os.tmpdir(), "cloud-auto-update-stage-"));
    process.chdir(os.tmpdir());
    let lockHandle;
    const state = { changes: [], deletedFiles: [], movedPaths: [], lockfileBackups: [], updatedApp: null };
    let updateApplied = false;
    let parentStopped = false;

    try {
        lockHandle = await acquireUpdateLock(lockPath);
        const archivePath = path.join(/*turbopackIgnore: true*/ stageRoot, "release.tar.gz");
        const sourceRoot = path.join(/*turbopackIgnore: true*/ stageRoot, "release");
        await fs.mkdir(sourceRoot);
        await downloadArchive(release.archiveUrl, archivePath);
        await run("tar", ["-xzf", archivePath, "-C", sourceRoot, "--strip-components=1"], { stdio: "inherit" });
        await writeResult(resultPath, { status: "prepared", version: release.version });

        if (!manualUpdate) {
            process.kill(parentPid, "SIGTERM");
            await waitForParentExit(parentPid);
            parentStopped = true;
        }

        const result = await installRelease({
            appRoot,
            stageRoot,
            sourceRoot,
            runtime,
            runtimeArgs,
            packageManager,
            manualUpdate,
            release,
            resultPath,
            state
        });
        state.updatedApp = result.updatedApp;
        updateApplied = true;
        for (const movedPath of state.movedPaths) {
            await fs.rm(movedPath.backupPath, { recursive: true, force: true }).catch((error) => {
                console.error("Could not remove successful update runtime backup:", error);
            });
        }
        await fs.rm(stageRoot, { recursive: true, force: true }).catch((error) => {
            console.error("Could not remove successful update staging files:", error);
        });
    } catch (error) {
        let failureMessage = error?.message || String(error);
        if (state.updatedApp && state.updatedApp.exitCode === null) await stopChild(state.updatedApp).catch((stopError) => {
            failureMessage += `; updated server shutdown failed: ${stopError.message}`;
        });

        let rolledBack = false;
        if (state.changes.length || state.deletedFiles.length || state.movedPaths.length || state.lockfileBackups.length) {
            try {
                await rollback(state);
                rolledBack = true;
            } catch (rollbackError) {
                failureMessage += `; rollback failed: ${rollbackError.message}`;
            }
        }
        await fs.writeFile(`${resultPath}.failed`, JSON.stringify({ version: release.version }), "utf8")
            .catch((markerError) => {
                console.error("Could not save failed release marker:", markerError);
            });
        if (parentStopped && !manualUpdate) {
            try {
                const oldEnv = { ...process.env, CLOUD_AUTO_UPDATE_RESULT_FILE: resultPath };
                const oldApp = await startApp(runtime, runtimeArgs, appRoot, oldEnv);
                const readiness = await waitForAppReady(oldApp, getHealthUrl());
                if (!readiness.ready) failureMessage += `; recovery server failed: ${readiness.message}`;
            } catch (restartError) {
                failureMessage += `; recovery server could not start: ${restartError.message}`;
            }
        } else if (!manualUpdate && await pidIsRunning(parentPid).catch(() => false)) {
            failureMessage += "; the existing Cloud process was left running";
        }

        if (rolledBack) {
            await fs.rm(path.join(/*turbopackIgnore: true*/ stageRoot, "backup"), { recursive: true, force: true });
        }
        await writeResult(resultPath, {
            status: "failed",
            version: release.version,
            message: failureMessage,
            failedAt: new Date().toISOString(),
            log: "inherited server output"
        }).catch((writeError) => {
            console.error("Could not save automatic update failure state:", writeError);
        });
        if (state.changes.length || state.deletedFiles.length || state.movedPaths.length || state.lockfileBackups.length) {
            console.error(`Automatic update failed: ${failureMessage}`);
        }
        if (rolledBack) {
            await fs.rm(stageRoot, { recursive: true, force: true }).catch((cleanupError) => {
                console.error("Could not remove rolled-back update staging files:", cleanupError);
            });
        }
        process.exitCode = 1;
    } finally {
        if (lockHandle) await lockHandle.close().catch(() => { });
        if (lockHandle) {
            await fs.unlink(lockPath).catch((error) => {
                if (error.code !== "ENOENT") console.error("Could not remove automatic update lock:", error);
            });
        }
        if (!updateApplied && !state.changes.length && !state.deletedFiles.length && !state.movedPaths.length && !state.lockfileBackups.length) {
            await fs.rm(stageRoot, { recursive: true, force: true }).catch((error) => {
                console.error("Could not clean automatic update staging files:", error);
            });
        }
    }
}

main().catch(async (error) => {
    const resultPath = process.env.CLOUD_UPDATE_RESULT_FILE;
    if (resultPath) {
        const result = {
            status: "failed",
            version: "unknown",
            message: error?.message || String(error),
            failedAt: new Date().toISOString()
        };
        try {
            result.version = JSON.parse(process.env.CLOUD_UPDATE_RELEASE || "{}").version || "unknown";
            await fs.writeFile(`${resultPath}.failed`, JSON.stringify({ version: result.version }), "utf8");
            await writeResult(resultPath, result);
        } catch (writeError) {
            console.error("Could not save automatic update failure state:", writeError);
        }
    }
    console.error("Automatic update worker failed:", error);
    process.exitCode = 1;
});
