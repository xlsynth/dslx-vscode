/* --------------------------------------------------------------------------------------------
 * Copyright 2023 (c) Kamyar Mohajerani. All rights reserved.
 * Licensed under the Apache 2.0 License.
 * See the included LICENSE file in the project root for license information.
 * ------------------------------------------------------------------------------------------ */

import { ExtensionContext, OutputChannel, TextDocument, window, workspace } from 'vscode';
import { LanguageClient, LanguageClientOptions, State, TransportKind } from 'vscode-languageclient/node';

type Language = 'bx' | 'dslx';

const clients = new Map<Language, LanguageClient>();
const output = new Map<Language, OutputChannel>();

function open({ languageId: language, uri }: TextDocument) {
    if (uri.scheme !== 'file' || (language !== 'bx' && language !== 'dslx') || clients.has(language)) {
        return;
    }
    const config = workspace.getConfiguration(language);
    const command = config.get<string>('languageServerPath');
    if (!command) {
        return;
    }

    const args: string[] = [];
    const name = `${language.toUpperCase()} Language Server`;
    if (!output.has(language)) {
        output.set(language, window.createOutputChannel(name));
    }
    const options: LanguageClientOptions = {
        documentSelector: [{ scheme: 'file', language }],
        outputChannel: output.get(language),
    };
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
        name,
        { command, args, transport: TransportKind.stdio },
        options
    );
    clients.set(language, client);
    const listener = client.onDidChangeState(({ newState }) => {
        if (newState !== State.Stopped) {
            return;
        }
        // During automatic restart the client moves through Stopped to Starting
        // in the same turn. Only retire clients that remain stopped.
        queueMicrotask(() => {
            if (client.state !== State.Stopped) {
                return;
            }
            listener.dispose();
            client.diagnostics?.dispose();
            if (clients.get(language) === client) {
                clients.delete(language);
            }
        });
    });
    // LanguageClient reports launch errors and transitions to Stopped.
    void client.start().catch(() => undefined);
}

export function activate(context: ExtensionContext): void {
    context.subscriptions.push(workspace.onDidOpenTextDocument(open));
    workspace.textDocuments.forEach(open);
}

export async function deactivate(): Promise<void> {
    const stops: Promise<void>[] = [];
    for (const client of clients.values()) {
        if (client.isRunning()) {
            stops.push(client.stop());
        } else if (client.state === State.Starting) {
            // start() returns the pending initialization promise. Stop a late
            // arrival without holding up shutdown if the server never replies.
            void client.start().then(() => client.stop()).catch(() => undefined);
        }
    }
    clients.clear();
    await Promise.allSettled(stops);
    output.forEach(channel => channel.dispose());
    output.clear();
}
