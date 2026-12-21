/* --------------------------------------------------------------------------------------------
 * Copyright 2023 (c) Kamyar Mohajerani. All rights reserved.
 * Licensed under the Apache 2.0 License.
 * See the included LICENSE file in the project root for license information.
 * ------------------------------------------------------------------------------------------ */

import { ExtensionContext, TextDocument, workspace } from 'vscode';
import { LanguageClient, LanguageClientOptions, TransportKind } from 'vscode-languageclient/node';

type Language = 'bx' | 'dslx';

// Multiple documents can open while the first server is still starting.
const clients = new Map<Language, Promise<LanguageClient | undefined>>();

async function start(language: Language): Promise<LanguageClient | undefined> {
    const config = workspace.getConfiguration(language);
    const command = config.get<string>('languageServerPath');
    if (!command) {
        return;
    }

    const args: string[] = [];
    const options: LanguageClientOptions = { documentSelector: [{ scheme: 'file', language }] };
    if (language === 'bx') {
        options.initializationOptions = {
            importPaths: config.get<string[]>('importPaths', []),
            stdlibPath: config.get<string>('stdlibPath') || undefined,
        };
    } else {
        args.push('--dslx_path', config.get<string>('dslxPath', ''));
        args.push('--stdlib_path', config.get<string>('stdlibPath', 'xls/dslx/stdlib'));
        const flags = config.get<string>('languageServerExtraFlags');
        if (flags) {
            args.push(...flags.split(' '));
        }
        args.push('--');
    }

    const client = new LanguageClient(
        `${language}LanguageServer`,
        `${language.toUpperCase()} Language Server`,
        { command, args, transport: TransportKind.stdio },
        options
    );
    try {
        await client.start();
        return client;
    } catch {
        // LanguageClient already reports startup errors. Allow the next file to retry.
        clients.delete(language);
    }
}

function open({ languageId, uri }: TextDocument) {
    if (uri.scheme !== 'file' || (languageId !== 'bx' && languageId !== 'dslx')) {
        return;
    }
    if (!clients.has(languageId)) {
        clients.set(languageId, start(languageId));
    }
    return clients.get(languageId);
}

export async function activate(context: ExtensionContext): Promise<void> {
    context.subscriptions.push(workspace.onDidOpenTextDocument(open));
    await Promise.all(workspace.textDocuments.map(open));
}

export async function deactivate(): Promise<void> {
    const started = await Promise.all(clients.values());
    clients.clear();
    await Promise.all(started.map(client => client?.isRunning() ? client.stop() : undefined));
}
