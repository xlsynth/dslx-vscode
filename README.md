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

After building the extension, run the following command with a navigation-capable
`xlsynth-bx-ls` on PATH in a clean VS Code profile. The test checks a field
definition, its hover and an unsaved documentation edit in an imported file.

```sh
code --extensionDevelopmentPath="$PWD" --extensionTestsPath="$PWD/scripts/bx.test.js" "$PWD/testFixture"
```

The TextMate scope assertions are in `testFixture/highlighting.bx`. Run
`vscode-tmgrammar-test testFixture/highlighting.bx` with that tool installed.
