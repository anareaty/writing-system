import { Modal, Setting, SuggestModal, TFile } from "obsidian"
import WritingSystemPlugin from "./main"

import { createChapter, createProject, createProjectContent } from "./utils"




export class SelectProjectModal extends SuggestModal<TFile> {
  plugin: WritingSystemPlugin
  container: HTMLElement
  values: TFile[]
  renderViewType: string

  constructor (container: HTMLElement, plugin: WritingSystemPlugin, renderViewType: string) {
    super(plugin.app)
    this.plugin = plugin
    this.container = container
    this.values = plugin.app.vault.getMarkdownFiles()
    this.renderViewType = renderViewType
  }

  getSuggestions(query: string) {
    return this.values.filter((val) => {
      return val.basename.toLowerCase().includes(query.toLowerCase());
    });
  }

  async renderSuggestion(val: TFile, el: HTMLElement) {
    let name = val.basename
    let path = val.path;
    el.createEl("div", {text: name})
    let pathEl = el.createEl("div", {text: path})
    pathEl.setCssProps({"font-size": "0.9em", "opacity": "0.6"})
  }

  async onChooseSuggestion(file: TFile) {
    if (file) {
      this.plugin.settings.selectedProject = file.path
      this.plugin.settings.selectedFolder = ""
      await this.plugin.saveSettings()
      createProjectContent(this.container, this.plugin, this.renderViewType)
    }
  }

}





export class SelectFolderModal extends SuggestModal<string> {
  plugin: WritingSystemPlugin
  container: HTMLElement
  values: string[]
  renderViewType: string

  constructor (container: HTMLElement, plugin: WritingSystemPlugin, renderViewType: string) {
    super(plugin.app)
    this.plugin = plugin
    this.container = container
    this.renderViewType = renderViewType

    let projectPath = plugin.settings.selectedProject
    let projectFolder = ""

    if (projectPath.contains("/")) {
      projectFolder = projectPath.replace(/(.*\/)([^\/]+)/, "$1")
    }

    let folders = plugin.app.vault.getAllFolders()
    let folderNames = folders.map(f => f.path).filter(f => f.startsWith(projectFolder))
    folderNames.unshift(projectFolder.replace(/\/$/, ""))
    folderNames.unshift("")
    this.values = folderNames
  }

  getSuggestions(query: string) {
    return this.values.filter((val) => {
      return val.toLowerCase().includes(query.toLowerCase());
    });
  }

  async renderSuggestion(val: string, el: HTMLElement) {
    if (val === "") val = "Все папки"
    el.append(val)
  }

  async onChooseSuggestion(val: string) {
    if (val || val === "") {
      this.plugin.settings.selectedFolder = val
      await this.plugin.saveSettings()
      createProjectContent(this.container, this.plugin, this.renderViewType)
    }
  }

}








export class PromptModal extends Modal {
  plugin: WritingSystemPlugin
  container: HTMLElement
  type: string
  result: string
  renderViewType: string

  constructor(container: HTMLElement, plugin: WritingSystemPlugin, type: string, renderViewType: string) {
    super(plugin.app);
    this.eventInput = this.eventInput.bind(this);
    this.type = type;
    this.plugin = plugin
    this.container = container
    this.result = "";
    this.renderViewType = renderViewType
  }
  eventInput(e: KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      this.close();
    }
  }
  onOpen() {
    const { contentEl } = this;
    let promptSetting = new Setting(contentEl)
    .setName("Название")
    .addText(
      (text) => text
      .setValue(this.result)
      .onChange((value) => {
        this.result = value;
      })
    ).addButton(
      (btn) => btn
      .setButtonText("Сохранить")
      .setCta()
      .onClick(() => {
        this.close();
      })
    );
    promptSetting.settingEl.classList.add("prompt-setting");
    contentEl.addEventListener("keydown", this.eventInput);
    
  }
  onClose() {
    const { contentEl } = this;
    contentEl.empty();
    this.contentEl.removeEventListener("keydown", this.eventInput);

    if (!this.result) return

    if (this.type == "project") {
      createProject(this.result, this.container, this.plugin, this.renderViewType)
    } else if (this.type == "chapter") {
      createChapter(this.result, this.container, this.plugin, this.renderViewType)
    }
  }
};