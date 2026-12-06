import { Notice, Plugin, TFolder, normalizePath } from "obsidian";
import { PythonView, VIEW_TYPE } from "./view";
import { DEFAULT_SETTINGS, PythonEditorSettingTab } from "./settings";
import type { PythonEditorSettings } from "./settings";

export default class PythonEditorViewerPlugin extends Plugin {
  settings: PythonEditorSettings = { ...DEFAULT_SETTINGS };

  async onload(): Promise<void> {
    await this.loadSettings();

    this.registerView(VIEW_TYPE, (leaf) => new PythonView(leaf, () => this.settings));

    const extensions = this.settings.openPyiFiles ? ["py", "pyi"] : ["py"];
    try {
      this.registerExtensions(extensions, VIEW_TYPE);
    } catch (error) {
      // Another plugin may already handle one of these extensions.
      new Notice(`Python Editor Viewer: could not register ${extensions.join(", ")} files. ${errorText(error)}`);
    }

    this.addCommand({
      id: "new-python-file",
      name: "New Python file",
      callback: () => {
        const sourcePath = this.app.workspace.getActiveFile()?.path ?? "";
        void this.createPythonFile(this.app.fileManager.getNewFileParent(sourcePath));
      },
    });

    this.addCommand({
      id: "find-in-python-file",
      name: "Find in Python file",
      checkCallback: (checking) => {
        const view = this.app.workspace.getActiveViewOfType(PythonView);
        if (!view) return false;
        if (!checking) view.openSearch();
        return true;
      },
    });

    // Right-click a folder or file in the file explorer: "New Python file" in that folder.
    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        const folder = file instanceof TFolder ? file : file.parent;
        if (!folder) return;
        menu.addItem((item) =>
          item
            .setTitle("New Python file")
            .setIcon("file-code")
            .onClick(() => void this.createPythonFile(folder)),
        );
      }),
    );

    this.addSettingTab(new PythonEditorSettingTab(this.app, this));
  }

  async loadSettings(): Promise<void> {
    this.settings = { ...DEFAULT_SETTINGS, ...(await this.loadData()) };
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
      if (leaf.view instanceof PythonView) leaf.view.applySettings();
    }
  }

  // Creates "Untitled.py" (or "Untitled 1.py", ...) in the folder and opens it.
  private async createPythonFile(folder: TFolder): Promise<void> {
    const prefix = folder.isRoot() ? "" : `${folder.path}/`;
    let path = normalizePath(`${prefix}Untitled.py`);
    for (let i = 1; this.app.vault.getAbstractFileByPath(path); i++) {
      path = normalizePath(`${prefix}Untitled ${i}.py`);
    }
    try {
      const file = await this.app.vault.create(path, "");
      await this.app.workspace.getLeaf(false).openFile(file);
    } catch (error) {
      new Notice(`Could not create ${path}. ${errorText(error)}`);
    }
  }
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
