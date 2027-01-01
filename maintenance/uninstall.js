// maintenance/uninstall.js

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { spawn, spawnSync } = require('child_process');

const projectRoot = path.resolve(/*turbopackIgnore: true*/ __dirname, '..');
const packageCleanupConfirmation = 'CLOUD_UNINSTALL_PACKAGE_CLEANUP_CONFIRMED';

function quoteForPowerShell(value) {
    return `'${String(value).replace(/'/g, "''")}'`;
}

function quoteForWindowsArgument(value) {
    return `"${String(value).replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1')}"`;
}

function getPowerShellPath() {
    return path.join(/*turbopackIgnore: true*/
        process.env.SystemRoot || 'C:\\Windows',
        'System32',
        'WindowsPowerShell',
        'v1.0',
        'powershell.exe',
    );
}

function findNativeWindowsCommand(command) {
    const wherePath = path.join(/*turbopackIgnore: true*/ process.env.SystemRoot || 'C:\\Windows', 'System32', 'where.exe');
    const result = spawnSync(wherePath, [command], {
        cwd: projectRoot,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
    });
    if (result.status !== 0) return null;

    return result.stdout
        .split(/\r?\n/)
        .map((candidate) => candidate.trim())
        .find((candidate) => /\.exe$/i.test(candidate)) || null;
}

function run(command, args) {
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, {
            cwd: projectRoot,
            stdio: 'inherit',
            shell: false,
        });

        child.once('error', reject);
        child.once('close', (code) => {
            if (code === 0) resolve();
            else reject(new Error(`${command} ${args.join(' ')} exited with code ${code}`));
        });
    });
}

function isWindowsAdministrator() {
    const result = spawnSync(getPowerShellPath(), [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        '([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)',
    ], {
        cwd: projectRoot,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
        windowsHide: true,
    });

    return result.status === 0 && result.stdout.trim().toLowerCase() === 'true';
}

function isWithinPath(parent, target) {
    const relativePath = path.relative(parent, target);
    return relativePath === ''
        || (!path.isAbsolute(relativePath) && relativePath !== '..' && !relativePath.startsWith(`..${path.sep}`));
}

function getChocolateyInstallation() {
    const commandPath = findNativeWindowsCommand('choco');
    const configuredRoots = [
        process.env.ChocolateyInstall,
        path.join(/*turbopackIgnore: true*/ process.env.ProgramData || 'C:\\ProgramData', 'chocolatey'),
    ].filter(Boolean);
    const configuredCommand = configuredRoots
        .map((root) => path.join(/*turbopackIgnore: true*/ root, 'bin', 'choco.exe'))
        .find((candidate) => fs.existsSync(candidate));
    const executable = commandPath || configuredCommand;
    if (!executable) return null;
    const root = path.resolve(/*turbopackIgnore: true*/ path.dirname(path.dirname(executable)));
    const projectPath = path.resolve(/*turbopackIgnore: true*/ projectRoot);

    if (
        root === path.parse(root).root
        || isWithinPath(projectPath, root)
        || isWithinPath(root, projectPath)
        || !fs.existsSync(path.join(/*turbopackIgnore: true*/ root, 'lib'))
    ) {
        throw new Error(`Refusing to remove an invalid Chocolatey installation path: ${root}`);
    }

    return { executable, root };
}

function removeProjectDirectories() {
    for (const directory of ['.next', 'node_modules']) {
        const target = path.resolve(/*turbopackIgnore: true*/ projectRoot, directory);
        if (path.dirname(target) !== path.resolve(/*turbopackIgnore: true*/ projectRoot)) {
            throw new Error(`Refusing to remove a directory outside the project: ${target}`);
        }

        fs.rmSync(target, { recursive: true, force: true });
        console.log(`Removed ${directory}.`);
    }
}

function confirmPackageCleanup() {
    if (!process.stdin.isTTY || !process.stdout.isTTY) {
        console.log('Skipping optional Chocolatey and FFmpeg removal because this session is non-interactive.');
        return Promise.resolve(false);
    }

    const terminal = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    });

    return new Promise((resolve) => {
        terminal.question(
            'Uninstall Chocolatey-managed FFmpeg and remove Chocolatey only if no other packages remain? [y/N] ',
            (answer) => {
                terminal.close();
                resolve(/^y(?:es)?$/i.test(answer.trim()));
            },
        );
    });
}

async function restartAsAdministrator() {
    const argumentsLine = process.argv
        .slice(1)
        .map(quoteForWindowsArgument)
        .join(' ');
    const script = [
        `$env:${packageCleanupConfirmation} = 'true'`,
        `$uninstall = Start-Process -FilePath ${quoteForPowerShell(process.execPath)} -ArgumentList ${quoteForPowerShell(argumentsLine)} -WorkingDirectory ${quoteForPowerShell(projectRoot)} -Verb RunAs -Wait -PassThru`,
        'exit $uninstall.ExitCode',
    ].join('; ');
    const encodedScript = Buffer.from(script, 'utf16le').toString('base64');

    console.log('Requesting Administrator approval to uninstall FFmpeg and Chocolatey...');
    await run(getPowerShellPath(), [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-EncodedCommand',
        encodedScript,
    ]);
}

function getRemainingChocolateyPackages(installRoot) {
    const libraryPath = path.join(/*turbopackIgnore: true*/ installRoot, 'lib');
    return fs.readdirSync(libraryPath, { withFileTypes: true })
        .filter((entry) => !['chocolatey', 'chocolatey.nupkg'].includes(entry.name.toLowerCase()))
        .map((entry) => entry.name);
}

async function removeChocolatey(installRoot) {
    const installPath = path.resolve(/*turbopackIgnore: true*/ installRoot);
    const binPath = path.join(/*turbopackIgnore: true*/ installPath, 'bin');
    const script = [
        "$ErrorActionPreference = 'Stop'",
        `$installPath = ${quoteForPowerShell(installPath)}`,
        `$binPath = ${quoteForPowerShell(binPath)}`,
        "foreach ($scope in @('Machine', 'User')) {",
        "  $currentPath = [Environment]::GetEnvironmentVariable('Path', $scope)",
        '  if ($currentPath) {',
        "    $updatedPath = ($currentPath -split ';' | Where-Object {",
        "      $entry = [Environment]::ExpandEnvironmentVariables($_.Trim())",
        "      -not [string]::Equals($entry.TrimEnd('\\'), $binPath.TrimEnd('\\'), [StringComparison]::OrdinalIgnoreCase)",
        '    }) -join \';\'',
        "    [Environment]::SetEnvironmentVariable('Path', $updatedPath, $scope)",
        '  }',
        "  [Environment]::SetEnvironmentVariable('ChocolateyInstall', $null, $scope)",
        '}',
        'Remove-Item -LiteralPath $installPath -Recurse -Force',
    ].join('\n');
    const encodedScript = Buffer.from(script, 'utf16le').toString('base64');

    await run(getPowerShellPath(), [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-EncodedCommand',
        encodedScript,
    ]);
}

async function removeOptionalPackages(installation) {
    const ffmpegPackagePath = path.join(/*turbopackIgnore: true*/ installation.root, 'lib', 'ffmpeg');
    if (fs.existsSync(ffmpegPackagePath)) {
        console.log('Uninstalling FFmpeg with Chocolatey...');
        await run(installation.executable, ['uninstall', 'ffmpeg', '--yes']);
    } else {
        console.log('No Chocolatey-managed FFmpeg package was found.');
    }

    const remainingPackages = getRemainingChocolateyPackages(installation.root);
    if (remainingPackages.length > 0) {
        console.log(`Keeping Chocolatey because other packages remain: ${remainingPackages.join(', ')}`);
        return;
    }

    console.log('No other Chocolatey packages remain; removing Chocolatey...');
    await removeChocolatey(installation.root);
    console.log('Chocolatey was removed.');
}

async function main() {
    removeProjectDirectories();

    if (process.platform !== 'win32') {
        console.log('Optional Chocolatey and FFmpeg removal is only available on Windows.');
        return;
    }

    const installation = getChocolateyInstallation();
    if (!installation) {
        console.log('Chocolatey is not installed; no optional package cleanup is needed.');
        return;
    }

    const alreadyConfirmed = process.env[packageCleanupConfirmation] === 'true';
    const shouldRemovePackages = alreadyConfirmed || await confirmPackageCleanup();
    if (!shouldRemovePackages) {
        console.log('Keeping Chocolatey and FFmpeg.');
        return;
    }

    if (!isWindowsAdministrator()) {
        await restartAsAdministrator();
        return;
    }

    await removeOptionalPackages(installation);
    console.log('Cloud uninstall is complete.');
}

main().catch((error) => {
    console.error('Cloud uninstall failed:', error?.message || error);
    process.exitCode = 1;
});
