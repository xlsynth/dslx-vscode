#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0

const fs = require('node:fs');
const path = require('node:path');
const { createMessageConnection, StreamMessageReader, StreamMessageWriter } = require('vscode-jsonrpc/node');
const waitFor = require('./wait');

const args = process.argv.slice(2);
const language = args.includes('--dslx_path') ? 'dslx' : 'bx';
const file = name => path.join(process.env.BX_TEST_DIR, name);
const server = createMessageConnection(new StreamMessageReader(process.stdin), new StreamMessageWriter(process.stdout));
server.onRequest('initialize', async ({ initializationOptions }) => {
    fs.appendFileSync(file('starts'), JSON.stringify({ language, args, initializationOptions }) + '\n');
    if (language === 'bx') {
        await waitFor('BX initialization release', () => fs.existsSync(file('release')));
    }
    return { capabilities: { textDocumentSync: 1 } };
});
server.onNotification('textDocument/didOpen', ({ textDocument: { uri } }) => {
    if (language === 'bx' && fs.existsSync(file('crash'))) {
        fs.unlinkSync(file('crash'));
        process.exit(1);
    }
    const point = { line: 0, character: 0 };
    server.sendNotification('textDocument/publishDiagnostics', {
        uri, diagnostics: [{ range: { start: point, end: point }, message: language }],
    });
});
server.onRequest('shutdown', () => {
    fs.writeFileSync(file(language + '.shutdown'), 'shutdown');
    return null;
});
server.onNotification('exit', () => process.exit(0));
process.stdin.on('end', () => process.exit(0));
server.listen();
