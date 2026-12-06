import { TextFileView, WorkspaceLeaf } from "obsidian";
import { Annotation, Compartment, EditorState, Extension, Transaction } from "@codemirror/state";
import {
  EditorView,
  drawSelection,
  highlightActiveLine,
  highlightActiveLineGutter,
  keymap,
  lineNumbers,
} from "@codemirror/view";
import { defaultKeymap, history, historyKeymap, indentWithTab } from "@codemirror/commands";
import { HighlightStyle, bracketMatching, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { highlightSelectionMatches, openSearchPanel, search, searchKeymap } from "@codemirror/search";
import { tags as t } from "@lezer/highlight";
import { python } from "@codemirror/lang-python";
import type { PythonEditorSettings } from "./settings";

export const VIEW_TYPE = "python-editor-viewer";

// Marks transactions that load file text from disk, so they are not saved back as user edits.
const externalLoad = Annotation.define<boolean>();

// Syntax colors from Obsidian's own code-block variables, so .py files match the current theme.
const pythonHighlightStyle = HighlightStyle.define([
  {
    tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword, t.operatorKeyword, t.modifier, t.self],
    color: "var(--code-keyword)",
  },
  {
    tag: [t.function(t.variableName), t.function(t.definition(t.variableName)), t.function(t.propertyName)],
    color: "var(--code-function)",
  },
  { tag: [t.definition(t.className), t.className, t.typeName], color: "var(--code-tag)" },
  { tag: [t.string, t.special(t.string), t.docString], color: "var(--code-string)" },
  { tag: [t.number, t.bool, t.null, t.atom], color: "var(--code-value)" },
  { tag: [t.comment, t.lineComment, t.blockComment], color: "var(--code-comment)", fontStyle: "italic" },
  { tag: [t.propertyName, t.attributeName], color: "var(--code-property)" },
  {
    tag: [
      t.operator,
      t.arithmeticOperator,
      t.compareOperator,
      t.logicOperator,
      t.bitwiseOperator,
      t.updateOperator,
      t.definitionOperator,
      t.derefOperator,
    ],
    color: "var(--code-operator)",
  },
  { tag: [t.punctuation, t.separator, t.paren, t.squareBracket, t.brace], color: "var(--code-punctuation)" },
  { tag: [t.meta, t.escape], color: "var(--code-important)" },
  { tag: t.invalid, color: "var(--text-error)" },
]);

// Editor chrome in Obsidian's colors: background, gutter, selection, and the search panel.
const obsidianTheme = EditorView.theme({
  "&": {
    height: "100%",
    backgroundColor: "var(--background-primary)",
    color: "var(--code-normal, var(--text-normal))",
  },
  ".cm-scroller": {
    fontFamily: "var(--font-monospace)",
    fontSize: "var(--font-text-size)",
    lineHeight: "1.5",
  },
  ".cm-gutters": {
    backgroundColor: "var(--background-primary)",
    color: "var(--text-faint)",
    border: "none",
  },
  ".cm-activeLine, .cm-activeLineGutter": {
    backgroundColor: "var(--background-modifier-hover)",
  },
  ".cm-cursor": {
    borderLeftColor: "var(--text-normal)",
  },
  "&.cm-focused": {
    outline: "none",
  },
  ".cm-selectionBackground, &.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground": {
    backgroundColor: "var(--text-selection)",
  },
  ".cm-selectionMatch": {
    backgroundColor: "var(--text-selection)",
  },
  ".cm-searchMatch": {
    backgroundColor: "var(--text-highlight-bg)",
  },
  ".cm-searchMatch.cm-searchMatch-selected": {
    outline: "1px solid var(--text-accent)",
  },
  "&.cm-focused .cm-matchingBracket": {
    backgroundColor: "var(--background-modifier-active-hover)",
  },
  ".cm-panels": {
    backgroundColor: "var(--background-secondary)",
    color: "var(--text-normal)",
  },
  ".cm-panels.cm-panels-top": {
    borderBottom: "1px solid var(--background-modifier-border)",
  },
  ".cm-panels.cm-panels-bottom": {
    borderTop: "1px solid var(--background-modifier-border)",
  },
  ".cm-textfield": {
    backgroundColor: "var(--background-modifier-form-field)",
    color: "var(--text-normal)",
    border: "1px solid var(--background-modifier-border)",
  },
  ".cm-button": {
    backgroundImage: "none",
    backgroundColor: "var(--interactive-normal)",
    color: "var(--text-normal)",
    border: "1px solid var(--background-modifier-border)",
  },
});

function indentExtensions(size: number): Extension {
  return [EditorState.tabSize.of(size), indentUnit.of(" ".repeat(size))];
}

function wrapExtension(wrap: boolean): Extension {
  return wrap ? EditorView.lineWrapping : [];
}

export class PythonView extends TextFileView {
  private editor: EditorView | null = null;
  private readonly indentConfig = new Compartment();
  private readonly wrapConfig = new Compartment();

  constructor(leaf: WorkspaceLeaf, private readonly getSettings: () => PythonEditorSettings) {
    super(leaf);
  }

  getViewType(): string {
    return VIEW_TYPE;
  }

  getDisplayText(): string {
    return this.file ? this.file.name : "Python";
  }

  getIcon(): string {
    return "file-code";
  }

  // A fresh editor state, with its own empty undo history.
  private createState(doc: string): EditorState {
    const settings = this.getSettings();
    return EditorState.create({
      doc,
      extensions: [
        lineNumbers(),
        highlightActiveLineGutter(),
        highlightActiveLine(),
        drawSelection(),
        bracketMatching(),
        history(),
        search({ top: true }),
        highlightSelectionMatches(),
        keymap.of([indentWithTab, ...searchKeymap, ...defaultKeymap, ...historyKeymap]),
        this.indentConfig.of(indentExtensions(settings.tabSize)),
        this.wrapConfig.of(wrapExtension(settings.lineWrapping)),
        syntaxHighlighting(pythonHighlightStyle),
        python(),
        obsidianTheme,
        EditorView.updateListener.of((update) => {
          if (!update.docChanged) return;
          if (update.transactions.some((tr) => tr.annotation(externalLoad))) return;
          this.requestSave();
        }),
      ],
    });
  }

  async onOpen(): Promise<void> {
    this.contentEl.empty();
    this.contentEl.addClass("python-editor-viewer");
    this.editor = new EditorView({
      state: this.createState(""),
      parent: this.contentEl,
    });
  }

  async onClose(): Promise<void> {
    this.editor?.destroy();
    this.editor = null;
  }

  // Text that TextFileView writes to disk when saving.
  getViewData(): string {
    return this.editor ? this.editor.state.doc.toString() : "";
  }

  // Called when a file is opened (clear = true) or reloaded after a change on disk (clear = false).
  setViewData(data: string, clear: boolean): void {
    if (!this.editor) return;
    if (clear) {
      // A different file: replace the whole state so undo can't reach the previous file's text.
      this.editor.setState(this.createState(data));
      this.editor.scrollDOM.scrollTop = 0;
      return;
    }
    if (data === this.editor.state.doc.toString()) return;
    // Same file changed on disk: take the new text, but keep it out of the undo history.
    this.editor.dispatch({
      changes: { from: 0, to: this.editor.state.doc.length, insert: data },
      annotations: [externalLoad.of(true), Transaction.addToHistory.of(false)],
    });
  }

  clear(): void {
    this.editor?.setState(this.createState(""));
  }

  // Re-apply settings to an open editor without reloading the file.
  applySettings(): void {
    if (!this.editor) return;
    const settings = this.getSettings();
    this.editor.dispatch({
      effects: [
        this.indentConfig.reconfigure(indentExtensions(settings.tabSize)),
        this.wrapConfig.reconfigure(wrapExtension(settings.lineWrapping)),
      ],
    });
  }

  openSearch(): void {
    if (this.editor) openSearchPanel(this.editor);
  }
}
