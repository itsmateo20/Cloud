// maintenance/setup.js

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const projectRoot = path.resolve(/*turbopackIgnore: true*/ __dirname, '..');
const envPath = path.join(/*turbopackIgnore: true*/ projectRoot, '.env');
const envExamplePath = path.join(/*turbopackIgnore: true*/ __dirname, '.env.example');

function quoteForCmd(value) {
    const stringValue = String(value);
    if (stringValue.length === 0) return '""';
    return `"${stringValue.replace(/"/g, '""')}"`;
}

function quoteForPowerShell(value) {
    return `'${String(value).replace(/'/g, "''")}'`;
}

function quoteForWindowsArgument(value) {
    return `"${String(value).replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, '$1$1')}"`;
}

function findNativeWindowsCommand(command) {
    if (/\.(?:com|exe)$/i.test(command)) return command;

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
        .find((candidate) => /\.(?:com|exe)$/i.test(candidate)) || null;
}

function getCommandInvocation(command, args) {
    if (process.platform !== 'win32') return { command, args };

    const nativeCommand = findNativeWindowsCommand(command);
    if (nativeCommand) return { command: nativeCommand, args };

    const commandLine = [command, ...args].map(quoteForCmd).join(' ');
    return {
        command: process.env.ComSpec || 'cmd.exe',
        args: ['/d', '/s', '/c', commandLine],
    };
}

function run(command, args, options = {}) {
    return new Promise((resolve, reject) => {
        const { shell, ...spawnOptions } = options;
        const invocation = shell === false ? { command, args } : getCommandInvocation(command, args);
        const child = spawn(invocation.command, invocation.args, {
            cwd: projectRoot,
            stdio: 'inherit',
            shell: false,
            ...spawnOptions,
        });

        child.once('error', reject);
        child.once('close', (code) => {
            if (code === 0) resolve();
            else reject(new Error(`${command} ${args.join(' ')} exited with code ${code}`));
        });
    });
}

function commandIsAvailable(command, args = ['--version']) {
    const invocation = getCommandInvocation(command, args);
    const result = spawnSync(invocation.command, invocation.args, {
        cwd: projectRoot,
        stdio: 'ignore',
        shell: false,
    });
    return result.status === 0;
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

function refreshWindowsPath() {
    const result = spawnSync(getPowerShellPath(), [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        "[Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')",
    ], {
        cwd: projectRoot,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
    });

    if (result.status !== 0) {
        throw new Error(`Could not refresh PATH after installing FFmpeg: ${result.stderr.trim()}`);
    }

    const entries = `${process.env.PATH || ''};${result.stdout.trim()}`
        .split(';')
        .map((entry) => entry.trim())
        .filter(Boolean);
    process.env.PATH = [...new Set(entries)].join(';');
}

async function restartAsAdministrator() {
    const argumentsLine = process.argv
        .slice(1)
        .map(quoteForWindowsArgument)
        .join(' ');
    const script = [
        '$ErrorActionPreference = \'Stop\'',
        `$setup = Start-Process -FilePath ${quoteForPowerShell(process.execPath)} -ArgumentList ${quoteForPowerShell(argumentsLine)} -WorkingDirectory ${quoteForPowerShell(projectRoot)} -Verb RunAs -Wait -PassThru`,
        'exit $setup.ExitCode',
    ].join('; ');
    const encodedScript = Buffer.from(script, 'utf16le').toString('base64');

    console.log('FFmpeg is missing. Requesting Administrator approval to continue setup...');
    await run(getPowerShellPath(), [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-EncodedCommand',
        encodedScript,
    ], { shell: false });
}

async function elevateIfFFmpegNeedsInstallation() {
    if (process.platform !== 'win32' || commandIsAvailable('ffmpeg', ['-version'])) return false;

    refreshWindowsPath();
    if (commandIsAvailable('ffmpeg', ['-version']) || isWindowsAdministrator()) return false;

    await restartAsAdministrator();
    return true;
}

async function installChocolatey() {
    if (!isWindowsAdministrator()) {
        throw new Error('Chocolatey is not installed. Run setup from an Administrator terminal to install Chocolatey and FFmpeg.');
    }

    console.log('Installing Chocolatey...');
    const installScript = [
        "$ErrorActionPreference = 'Stop'",
        'try {',
        "  [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor 3072",
        "  $installer = Join-Path $env:TEMP 'install-chocolatey.ps1'",
        "  Invoke-WebRequest 'https://community.chocolatey.org/install.ps1' -UseBasicParsing -OutFile $installer",
        '  & $installer',
        "  if ($LASTEXITCODE -and $LASTEXITCODE -ne 0) { throw 'Chocolatey installer returned a non-zero exit code.' }",
        "} catch { Write-Error $_; exit 1 }",
    ].join('\n');

    await run(getPowerShellPath(), [
        '-NoProfile',
        '-ExecutionPolicy',
        'Bypass',
        '-Command',
        installScript,
    ], { shell: false });

    refreshWindowsPath();
    if (!commandIsAvailable('choco')) {
        throw new Error('Chocolatey installation completed, but choco is still unavailable on PATH.');
    }
}

function getLinuxPackageManager() {
    const packageManagers = [
        { command: 'apt-get', update: ['update'], install: ['install', '-y', 'ffmpeg'] },
        { command: 'dnf', install: ['install', '-y', 'ffmpeg'] },
        { command: 'yum', install: ['install', '-y', 'ffmpeg'] },
        { command: 'apk', install: ['add', '--no-cache', 'ffmpeg'] },
        { command: 'zypper', install: ['--non-interactive', 'install', 'ffmpeg'] },
        { command: 'pacman', install: ['-S', '--needed', '--noconfirm', 'ffmpeg'] },
    ];

    return packageManagers.find(({ command }) => commandIsAvailable(command));
}

async function runLinuxPackageCommand(command, args) {
    if (typeof process.getuid === 'function' && process.getuid() === 0) {
        await run(command, args);
        return;
    }

    if (!commandIsAvailable('sudo')) {
        throw new Error(`Installing FFmpeg with ${command} requires root privileges or sudo.`);
    }

    await run('sudo', [command, ...args]);
}

async function installFFmpeg() {
    if (process.platform === 'win32') {
        if (!commandIsAvailable('choco')) await installChocolatey();
        if (!isWindowsAdministrator()) {
            throw new Error('Installing FFmpeg with Chocolatey requires an Administrator terminal. Rerun setup as Administrator.');
        }

        console.log('Installing FFmpeg with Chocolatey...');
        await run('choco', ['install', 'ffmpeg', '--yes']);
        refreshWindowsPath();
        return;
    }

    if (process.platform === 'linux') {
        const packageManager = getLinuxPackageManager();
        if (!packageManager) {
            throw new Error('FFmpeg is missing and no supported Linux package manager was found (apt-get, dnf, yum, apk, zypper, or pacman). Install FFmpeg with your distribution package manager, then rerun setup.');
        }

        console.log(`Installing FFmpeg with ${packageManager.command}...`);
        if (packageManager.update) {
            await runLinuxPackageCommand(packageManager.command, packageManager.update);
        }
        await runLinuxPackageCommand(packageManager.command, packageManager.install);
        return;
    }

    throw new Error(`FFmpeg is missing, and setup cannot install it automatically on ${process.platform}. Install FFmpeg and add it to PATH.`);
}

async function prepareFFmpeg() {
    console.log('Checking FFmpeg...');
    if (!commandIsAvailable('ffmpeg', ['-version'])) {
        await installFFmpeg();
    }

    if (!commandIsAvailable('ffmpeg', ['-version'])) {
        throw new Error('FFmpeg installation finished, but "ffmpeg -version" still fails. Check the installation and PATH, then rerun setup.');
    }

    console.log('FFmpeg is ready.');
}

function readEnvValue(contents, key) {
    const assignment = new RegExp(`^[\\t ]*${key}[\\t ]*=[\\t ]*([^\\r\\n]*)`, 'm');
    const match = contents.match(assignment);
    if (!match) return null;

    return match[1].trim().replace(/^(['"])(.*)\1$/, '$2');
}

function setEnvValue(contents, key, value) {
    const assignment = new RegExp(`^[\\t ]*${key}[\\t ]*=[^\\r\\n]*`, 'm');
    const nextLine = `${key}=${JSON.stringify(value)}`;

    if (assignment.test(contents)) return contents.replace(assignment, nextLine);

    const separator = contents && !contents.endsWith('\n') ? '\n' : '';
    return `${contents}${separator}${nextLine}\n`;
}

function prepareEnvironment() {
    let contents;

    if (fs.existsSync(envPath)) {
        contents = fs.readFileSync(envPath, 'utf8');
    } else {
        if (!fs.existsSync(envExamplePath)) {
            throw new Error('.env.example is missing; cannot create the application environment file.');
        }
        contents = fs.readFileSync(envExamplePath, 'utf8');
        console.log('Created .env from .env.example.');
    }

    const configuredSecret = readEnvValue(contents, 'AUTH_SECRET');
    if (!configuredSecret || configuredSecret === 'AUTHSECRET') {
        contents = setEnvValue(contents, 'AUTH_SECRET', crypto.randomBytes(32).toString('base64url'));
        console.log('Generated a secure AUTH_SECRET in .env.');
    }

    const configuredRounds = Number(readEnvValue(contents, 'SHARE_PASSCODE_HASH_ROUNDS'));
    if (!Number.isInteger(configuredRounds) || configuredRounds < 4 || configuredRounds > 15) {
        contents = setEnvValue(contents, 'SHARE_PASSCODE_HASH_ROUNDS', '12');
        console.log('Configured SHARE_PASSCODE_HASH_ROUNDS to 12.');
    }

    if (!readEnvValue(contents, 'DATABASE_URL')) {
        contents = setEnvValue(contents, 'DATABASE_URL', 'file:./prisma/database.sqlite');
    }

    if (!readEnvValue(contents, 'UPLOAD_FOLDER')) {
        contents = setEnvValue(contents, 'UPLOAD_FOLDER', 'uploads');
    }

    fs.writeFileSync(envPath, contents, 'utf8');
}

function prepareStorageDirectories() {
    const dotenv = require('dotenv');
    const settings = dotenv.parse(fs.readFileSync(envPath, 'utf8'));
    const directories = [settings.UPLOAD_FOLDER || 'uploads', settings.TEMP_FOLDER]
        .filter((directory) => typeof directory === 'string' && directory.trim());

    for (const directory of directories) {
        const resolvedDirectory = path.isAbsolute(directory)
            ? directory
            : path.resolve(/*turbopackIgnore: true*/ projectRoot, directory);
        fs.mkdirSync(resolvedDirectory, { recursive: true });
    }
}

async function verifySharpRuntime() {
    const smokeTest = [
        "const sharp = require('sharp');",
        "sharp({ create: { width: 1, height: 1, channels: 3, background: '#000' } })",
        "  .png().toBuffer()",
        "  .then(() => console.log('Sharp native runtime is ready.'))",
        "  .catch((error) => { console.error(error); process.exitCode = 1; });",
    ].join('\n');

    await run(process.execPath, ['-e', smokeTest], { shell: false });
}

async function prepareSharpRuntime() {
    try {
        await verifySharpRuntime();
        return;
    } catch (error) {
        if (process.platform !== 'win32' || process.arch !== 'x64') {
            throw new Error(`Sharp native runtime check failed: ${error.message}`);
        }

        console.warn('Sharp native runtime check failed; reinstalling its Windows x64 optional dependency...');
        if (!commandIsAvailable('npm')) {
            throw new Error(`Sharp native runtime check failed and npm is unavailable: ${error.message}`);
        }

        const sharpPackagePath = path.join(/*turbopackIgnore: true*/ projectRoot, 'node_modules', 'sharp', 'package.json');
        const sharpVersion = JSON.parse(fs.readFileSync(sharpPackagePath, 'utf8')).version;
        await run('npm', [
            'install',
            '--no-save',
            '--package-lock=false',
            '--include=optional',
            '--os=win32',
            '--cpu=x64',
            `sharp@${sharpVersion}`,
        ]);
        await verifySharpRuntime();
    }
}

async function main() {
    if (await elevateIfFFmpegNeedsInstallation()) return;

    prepareEnvironment();

    const invokedByNpm = process.env.npm_config_user_agent?.startsWith('npm/');
    const useBun = !invokedByNpm && (process.versions.bun || commandIsAvailable('bun'));
    const packageManager = useBun ? 'bun' : 'npm';
    console.log(`Installing dependencies with ${packageManager}...`);
    await run(packageManager, ['install']);
    const telemetryCommand = packageManager === 'bun' ? 'bun' : 'npx';
    const telemetryArgs = packageManager === 'bun'
        ? ['x', 'next', 'telemetry', 'disable']
        : ['next', 'telemetry', 'disable'];
    console.log(`Disabling Next.js telemetry with ${packageManager}...`);
    await run(telemetryCommand, telemetryArgs);
    await prepareSharpRuntime();
    await prepareFFmpeg();

    prepareStorageDirectories();

    console.log('Preparing the database and Prisma client...');
    await run(process.execPath, [path.join(/*turbopackIgnore: true*/ 'maintenance', 'dbsetup.js')], {
        env: { ...process.env, CLOUD_SETUP_PACKAGE_MANAGER: packageManager },
        shell: false,
    });

    console.log('Cloud setup is complete.');
}

main().catch((error) => {
    console.error('Cloud setup failed:', error?.message || error);
    process.exitCode = 1;
});
