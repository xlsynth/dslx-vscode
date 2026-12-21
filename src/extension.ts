/* --------------------------------------------------------------------------------------------
 * Copyright 2023 (c) Kamyar Mohajerani. All rights reserved.
 * Licensed under the Apache 2.0 License.
 * See the included LICENSE file in the project root for license information.
 * ------------------------------------------------------------------------------------------ */

import { ExtensionContext, TextDocument, workspace, window } from 'vscode';
import { LanguageClient, TransportKind } from 'vscode-languageclient/node';

type Language = 'bx' | 'dslx';

const clients = new Map<Language, LanguageClient>();

function createClient(language: Language): LanguageClient {
    const config = workspace.getConfiguration(language);
    const command = config.get<string>('languageServerPath')!;
    const documentSelector = [{ scheme: 'file', language }];
    if (language === 'bx') {
        const importPaths = config.get<string[]>('importPaths', []);
        const stdlibPath = config.get<string>('stdlibPath') || undefined;
        return new LanguageClient(
            'bxLanguageServer',
            'BX Language Server',
            { command, transport: TransportKind.stdio },
            { documentSelector, initializationOptions: { importPaths, stdlibPath } }
        );
    }

    const args = [
        '--dslx_path', config.get<string>('dslxPath', ''),
        '--stdlib_path', config.get<string>('stdlibPath', 'xls/dslx/stdlib'),
    ];
    const extraFlags = config.get<string>('languageServerExtraFlags');
    if (extraFlags) {
        args.push(...extraFlags.split(' '));
    }
    args.push('--');
    return new LanguageClient(
        'dslxLanguageServer',
        'DSLX Language Server',
        { command, args, transport: TransportKind.stdio },
        { documentSelector }
    );
}

// Opening either language activates the extension. Start the other server
// only when its first file opens, even in mixed-language workspaces.
async function open(document: TextDocument): Promise<void> {
    const language = document.languageId;
    if (document.uri.scheme !== 'file' || (language !== 'bx' && language !== 'dslx') || clients.has(language)) {
        return;
    }
    const client = createClient(language);
    clients.set(language, client);
    try {
        await client.start();
    } catch (error) {
        void window.showErrorMessage(
            `Could not start ${language.toUpperCase()}. Check ${language}.languageServerPath and reload the window. ${error}`
        );
    }
}

export async function activate(context: ExtensionContext): Promise<void> {
    context.subscriptions.push(workspace.onDidOpenTextDocument(open));
    await Promise.all(workspace.textDocuments.map(open));
}

export async function deactivate(): Promise<void> {
    await Promise.all([...clients.values()].map(client => client.stop()));
    clients.clear();
}
