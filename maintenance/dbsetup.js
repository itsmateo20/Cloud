require('dotenv/config');
const { spawn } = require('child_process');
const path = require('path');

const projectRoot = path.resolve(/*turbopackIgnore: true*/ __dirname, '..');

function getCommandInvocation(command, args) {
    if (process.platform !== 'win32') return { command, args };

    return {
        command: process.env.ComSpec || 'cmd.exe',
        args: ['/d', '/s', '/c', [command, ...args].join(' ')],
    };
}

function run(command, args) {
    return new Promise((resolve, reject) => {
        const invocation = getCommandInvocation(command, args);
        const child = spawn(invocation.command, invocation.args, {
            cwd: projectRoot,
            stdio: 'inherit',
            shell: false,
            env: process.env,
        });

        child.once('error', reject);
        child.once('close', (code) => {
            if (code === 0) resolve();
            else reject(new Error(`${command} ${args.join(' ')} exited with code ${code}`));
        });
    });
}

async function main() {
    process.env.DATABASE_URL ||= 'file:./prisma/database.sqlite';
    const packageManager = process.env.CLOUD_SETUP_PACKAGE_MANAGER || (process.versions.bun ? 'bun' : 'npm');
    const runner = packageManager === 'bun' ? 'bun' : 'npx';
    const runnerArgs = packageManager === 'bun' ? ['x'] : [];

    console.log(`Updating the database with ${packageManager === 'bun' ? 'bun x' : runner}...`);
    await run(runner, [...runnerArgs, 'prisma', 'db', 'push']);
    await run(runner, [...runnerArgs, 'prisma', 'generate']);
    console.log('Database schema and Prisma client are ready.');
}

main().catch((error) => {
    console.error('Database setup failed:', error?.message || error);
    process.exitCode = 1;
});