# Python-Editor-Viewer

An Obsidian plugin for viewing and editing Python files (`.py`) in your vault, with syntax highlighting, line numbers, and search. Changes save back to the file. The plugin does not run Python code.

**Status:** early release (0.2.0). Desktop tested. Mobile is not tested yet.

## Features

- Syntax highlighting for Python source files (`.py`, and optionally `.pyi`).
- Colors follow your Obsidian theme, the same as Python code blocks in notes.
- Line numbers, active-line highlight, bracket matching.
- Find and replace (`Ctrl/Cmd+F`).
- Undo and redo, with Tab to indent. Saves automatically.
- **New Python file** from the command palette or by right-clicking a folder in the file explorer.

## Settings

| Setting | Default | What it does |
| --- | --- | --- |
| Wrap long lines | Off | Wrap wide lines instead of scrolling sideways. |
| Indent size | 4 spaces | Spaces per indent level (2, 4, or 8). |
| Open .pyi stub files | Off | Also open `.pyi` files in this editor. Needs a plugin reload or restart. |

## Commands

- **New Python file**: creates `Untitled.py` in your default new-file location and opens it.
- **Find in Python file**: opens the search bar. Use it if `Ctrl/Cmd+F` is taken by another hotkey; you can bind it to any key in **Settings → Hotkeys**.

## Privacy and safety

- Everything happens locally. The plugin makes no network requests.
- The plugin never runs Python code. It only reads and writes the text of the file you open.

## Verifying a release

Releases are built on GitHub from the tagged source, and `main.js` carries a build provenance attestation. To check a download:

```sh
gh attestation verify main.js --repo Valerian-arch/Obsidian-Python-Editor-Viewer
```

## Installing (manual)

1. Download `main.js` and `manifest.json` from the latest release.
2. Put them in `<your vault>/.obsidian/plugins/python-editor-viewer/`.
3. Enable the plugin under **Settings → Community plugins**.

## Building from source

```sh
npm install
npm run build      # production build (type-checks first)
npm run dev        # rebuilds on change
```

Then copy `main.js` and `manifest.json` into the plugin folder as above.

## Dependencies

- [@codemirror/lang-python](https://github.com/codemirror/lang-python) (MIT): Python syntax highlighting, bundled into `main.js`.
- The editor itself is CodeMirror 6, which Obsidian already includes. The plugin uses Obsidian's copy rather than bundling its own.

## Changelog

### 0.2.0

- Fixed: undo right after opening a file could empty it, and undo after switching files could bring back the previous file's text. Loading a file no longer goes into the undo history.
- Syntax colors now use Obsidian's theme code colors.
- Added find and replace.
- Added a settings tab: line wrapping (now off by default), indent size, `.pyi` files.
- Added the **New Python file** command and file-explorer menu item.

### 0.1.0

- First version: open and edit `.py` files with syntax highlighting.

## License

MIT. See the `LICENSE` file in this repository.
