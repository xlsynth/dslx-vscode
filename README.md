# DSLX and BX Language Support for Visual Studio Code

<div align='center'>
<img src='https://raw.githubusercontent.com/kammoh/dslx-vscode/main/images/xls_logo.png' alt='XLS Logo'>
</div>

## Overview

Open a `.x` or `.dslx` file for DSLX, or a `.bx` file for BX. Each
language has its own grammar and starts its own server on demand. Install
only the servers you use on the workspace host.

- DSLX uses `dslx_ls`. Set `dslx.languageServerPath` to override the executable.
- BX uses [`xlsynth-bx-ls`](https://github.com/xlsynth/xlsynth-crate/tree/main/xlsynth-bx-ls).
  Put it on PATH or set `bx.languageServerPath` to its absolute path in user
  settings. Reload the window after changing server settings.

## BX

Syntax highlighting, bracket matching and line comments work without the
server. The server supplies diagnostics and, in versions with navigation
support, definitions, type definitions, references, document symbols and
documentation hovers. Hover over `valid` in `p.valid` to see its field comment.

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

After building the extension, run the following command with a navigation-capable
`xlsynth-bx-ls` on PATH in a clean VS Code profile. The test checks a field
definition, its hover and an unsaved documentation edit in an imported file.

```sh
code --extensionDevelopmentPath="$PWD" --extensionTestsPath="$PWD/scripts/bx.test.js" "$PWD/testFixture"
```

The TextMate scope assertions are in `testFixture/highlighting.bx`. Run
`vscode-tmgrammar-test testFixture/highlighting.bx` with that tool installed.
