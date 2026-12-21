// SPDX-License-Identifier: Apache-2.0

const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { runTests } = require('@vscode/test-electron');

async function run(test, settings) {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bx-vscode-'));
    try {
        const user = path.join(dir, 'profile', 'User');
        await fs.mkdir(user, { recursive: true });
        await fs.writeFile(path.join(user, 'settings.json'), JSON.stringify(settings(dir)));
        await runTests({
            vscodeExecutablePath: process.env.VSCODE_EXECUTABLE,
            extensionDevelopmentPath: path.resolve(__dirname, '..'),
            extensionTestsPath: path.join(__dirname, test + '.test.js'),
            extensionTestsEnv: { BX_TEST_DIR: dir },
            launchArgs: ['--disable-extensions', '--user-data-dir=' + path.dirname(user),
                '--extensions-dir=' + path.join(dir, 'extensions')],
        });
        if (test === 'lifecycle') {
            assert.equal(await fs.readFile(path.join(dir, 'dslx.shutdown'), 'utf8'), 'shutdown');
        }
    } finally {
        await fs.rm(dir, { recursive: true, force: true, maxRetries: 3 });
    }
}

async function main() {
    await run('bx', () => ({ 'bx.languageServerPath': process.env.BX_LANGUAGE_SERVER || 'xlsynth-bx-ls' }));
    await run('lifecycle', dir => ({
        'bx.languageServerPath': path.join(dir, 'bx-server'),
        'bx.importPaths': ['lib'],
        'dslx.languageServerPath': path.join(__dirname, 'stub-server.js'),
        'dslx.dslxPath': 'lib:src',
        'dslx.stdlibPath': 'stdlib',
        'dslx.languageServerExtraFlags': '--flag value',
    }));
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
