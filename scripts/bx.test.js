// SPDX-License-Identifier: Apache-2.0

// Run in an Extension Development Host with xlsynth-bx-ls on PATH.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const vscode = require('vscode');
const { publisher, name } = require('../package.json');

exports.run = async function () {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bx-vscode-'));
    try {
        await checkFieldNavigation(dir);
    } finally {
        await fs.rm(dir, { recursive: true, force: true });
    }
};

async function checkFieldNavigation(dir) {
    const library = vscode.Uri.file(path.join(dir, 'bus.bx'));
    const caller = vscode.Uri.file(path.join(dir, 'read.bx'));
    await fs.writeFile(library.fsPath, [
        '/// One transfer.',
        'pub struct Packet {',
        '  /// True when a sample is present.',
        '  valid: bool,',
        '}',
    ].join('\n'));
    await fs.writeFile(caller.fsPath, 'use bus::Packet;\nfn read(p: Packet) -> bool { p.valid }\n');

    const document = await vscode.workspace.openTextDocument(caller);
    assert.equal(document.languageId, 'bx');
    const extension = vscode.extensions.getExtension(`${publisher}.${name}`);
    assert.ok(extension, 'BX extension under development');
    await extension.activate();
    const position = document.positionAt(document.getText().indexOf('valid'));
    const query = command => vscode.commands.executeCommand(command, caller, position);
    const [target] = await query('vscode.executeDefinitionProvider');
    assert.ok(target, 'definition of p.valid');
    assert.equal(target.uri.fsPath, library.fsPath);
    const imported = await vscode.workspace.openTextDocument(library);
    assert.equal(imported.getText(target.range), 'valid');

    const hover = async () => {
        const results = await query('vscode.executeHoverProvider');
        assert.equal(results.length, 1, 'one hover provider for both BX documents');
        return results[0].contents[0].value;
    };
    assert.match(await hover(), /True when a sample is present/);
    const edit = new vscode.WorkspaceEdit();
    const comment = imported.lineAt(target.range.start.line - 1);
    edit.replace(library, comment.range, '  /// Revised description.');
    assert.ok(await vscode.workspace.applyEdit(edit));
    try {
        assert.ok(imported.isDirty);
        assert.match(await hover(), /Revised description/);
    } finally {
        await imported.save();
    }
}
