# DSLX and BX Language Support for Visual Studio Code

<div align='center'>
<img src='https://raw.githubusercontent.com/kammoh/dslx-vscode/main/images/xls_logo.png' alt='XLS Logo'>
</div>

## Overview

Opening a `.x` or `.dslx` file starts `dslx_ls`. Set `dslx.languageServerPath`
to override the executable. Opening a `.bx` file starts
[`xlsynth-bx-ls`](https://github.com/xlsynth/xlsynth-crate/tree/main/xlsynth-bx-ls).
You only need the server for the language you use.

## BX

Put `xlsynth-bx-ls` on PATH on the workspace host or set `bx.languageServerPath`
to its absolute path in user settings. For highlighting without a server, set
`"bx.languageServerPath": ""`. Reload the window after changing settings.

The server provides diagnostics. Versions with navigation support also provide
definitions, type definitions, references, document symbols and hovers. For
example, hover over `valid` in `p.valid` to read the field comment.

```bx
pub struct Packet {
  /// True when the receiver can read the payload.
  valid: bool,
  payload: u8,
}

pub fn readable(p: Packet) -> bool { p.valid }
```

The server searches the current file's directory. Set `bx.importPaths` to
additional search directories such as `["src", "vendor"]`. Relative paths
start at the containing workspace folder. Set `bx.stdlibPath` only to
override the server's bundled DSLX standard library.

## Structure

```
.
├── src // Language Client
│   └── extension.ts // Language Client entry point
└── package.json // The extension manifest.
```

## Build

- Run `npm install`
- Run `npm run esbuild` to compile the client.
- To generate the VSIX package run `npm run package`.

## Check BX support

Run `npm run test:grammar` to check TextMate scopes. On macOS or Linux,
`npm test` also builds the extension and opens two temporary VS Code profiles.
The first checks field navigation and unsaved documentation edits with a
navigation-capable `xlsynth-bx-ls`. The second uses a test server to check
concurrent opens, DSLX arguments, restart recovery and shutdown.

Set `BX_LANGUAGE_SERVER` if the server is outside PATH. Set
`VSCODE_EXECUTABLE` to the VS Code executable to use a local installation.
Otherwise the test runner downloads VS Code.
