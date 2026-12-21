// SPDX-License-Identifier: Apache-2.0

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vscode = require('vscode');
const waitFor = require('./wait');

const file = name => path.join(process.env.BX_TEST_DIR, name);
const install = () => fs.symlinkSync(path.join(__dirname, 'stub-server.js'), file('bx-server'));
const starts = () => fs.existsSync(file('starts'))
    ? fs.readFileSync(file('starts'), 'utf8').trim().split('\n').map(line => JSON.parse(line))
    : [];

async function open(name) {
    fs.writeFileSync(file(name), 'fn f() {}');
    const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(file(name)));
    return () => vscode.languages.getDiagnostics(doc.uri).map(d => d.message);
}

exports.run = async function () {
    install();
    const first = await open('first.bx');
    await waitFor('BX launch', () => starts().length);
    const second = await open('second.bx');
    const dslx = await open('test.x');
    await waitFor('DSLX while BX is starting', () => dslx().includes('dslx'));
    fs.writeFileSync(file('release'), '');
    await waitFor('both BX documents', () => first().includes('bx') && second().includes('bx'));
    assert.deepEqual(starts(), [
        { language: 'bx', args: ['--stdio'], initializationOptions: { importPaths: ['lib'] } },
        { language: 'dslx', args: ['--dslx_path', 'lib:src', '--stdlib_path', 'stdlib', '--flag', 'value', '--', '--stdio'] },
    ]);

    // Fail the automatic restart. Disposing the failed client clears its diagnostics.
    fs.unlinkSync(file('bx-server'));
    fs.writeFileSync(file('crash'), '');
    await open('crash.bx');
    await waitFor('stale diagnostics to clear', () => first().length === 0);
    install();
    const retry = await open('retry.bx');
    await waitFor('BX recovery', () => retry().includes('bx'));
    assert.equal(starts().length, 3);

    // Leave BX stuck in initialize. The runner checks for a DSLX shutdown.
    fs.unlinkSync(file('release'));
    fs.writeFileSync(file('crash'), '');
    await open('again-crash.bx');
    await waitFor('BX restart', () => starts().length === 4);
};
