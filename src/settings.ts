import { App, PluginSettingTab, Setting } from "obsidian";
import type PythonEditorViewerPlugin from "./main";

export interface PythonEditorSettings {
  lineWrapping: boolean;
  tabSize: number;
  openPyiFiles: boolean;
}

export const DEFAULT_SETTINGS: PythonEditorSettings = {
  lineWrapping: false,
  tabSize: 4,
  openPyiFiles: false,
};

export class PythonEditorSettingTab extends PluginSettingTab {
  constructor(app: App, private readonly owner: PythonEditorViewerPlugin) {
    super(app, owner);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Wrap long lines")
      .setDesc("Wrap lines that are wider than the editor instead of scrolling sideways.")
      .addToggle((toggle) =>
        toggle.setValue(this.owner.settings.lineWrapping).onChange(async (value) => {
          this.owner.settings.lineWrapping = value;
          await this.owner.saveSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Indent size")
      .setDesc("Spaces per indent level. Python's style guide (PEP 8) uses 4.")
      .addDropdown((dropdown) =>
        dropdown
          .addOptions({ "2": "2 spaces", "4": "4 spaces", "8": "8 spaces" })
          .setValue(String(this.owner.settings.tabSize))
          .onChange(async (value) => {
            this.owner.settings.tabSize = Number(value);
            await this.owner.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Open .pyi stub files")
      .setDesc("Also open Python type stub files (.pyi) in this editor. Takes effect after you reload the plugin or restart Obsidian.")
      .addToggle((toggle) =>
        toggle.setValue(this.owner.settings.openPyiFiles).onChange(async (value) => {
          this.owner.settings.openPyiFiles = value;
          await this.owner.saveSettings();
        }),
      );
  }
}
