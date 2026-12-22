// setup.js

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const projectRoot = __dirname;
const envPath = path.join(projectRoot, '.env');
const envExamplePath = path.join(projectRoot, '.env.example');

function getCommandInvocation(command, args) {
    if (process.platform !== 'win32') return { command, args };

    return {
        command: process.env.ComSpec || 'cmd.exe',
        args: ['/d', '/s', '/c', [command, ...args].join(' ')],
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

function commandIsAvailable(command) {
    const invocation = getCommandInvocation(command, ['--version']);
    const result = spawnSync(invocation.command, invocation.args, {
        cwd: projectRoot,
        stdio: 'ignore',
        shell: false,
    });
    return result.status === 0;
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
            : path.resolve(projectRoot, directory);
        fs.mkdirSync(resolvedDirectory, { recursive: true });
    }
}

async function main() {
    prepareEnvironment();

    const invokedByNpm = process.env.npm_config_user_agent?.startsWith('npm/');
    const useBun = !invokedByNpm && (process.versions.bun || commandIsAvailable('bun'));
    const packageManager = useBun ? 'bun' : 'npm';
    console.log(`Installing dependencies with ${packageManager}...`);
    await run(packageManager, ['install']);

    prepareStorageDirectories();

    console.log('Preparing the database and Prisma client...');
    await run(process.execPath, ['dbsetup.js'], {
        env: { ...process.env, CLOUD_SETUP_PACKAGE_MANAGER: packageManager },
        shell: false,
    });

    console.log('Cloud setup is complete.');
}

main().catch((error) => {
    console.error('Cloud setup failed:', error?.message || error);
    process.exitCode = 1;
});
