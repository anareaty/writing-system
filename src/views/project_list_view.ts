import { ItemView, TFile, TFolder, Notice, WorkspaceLeaf, setIcon, setTooltip, SuggestModal, Setting, Modal, Menu, Platform } from 'obsidian';
import WritingSystemPlugin from 'src/main';
import { PromptModal, SelectFolderModal, SelectProjectModal } from 'src/modals';
import { addDragListeners, addDropListeners, arraymove, createCardMenu, createProjectContent, createProjectHeader, createStatusMenu, openChapterFile, updateFileNameFromElText, updateStatusColor } from 'src/utils';
//import { setTimeout } from 'timers/promises';




export const VIEW_TYPE_PROJECT_LIST = 'project-list-view';








export class ProjectListView extends ItemView {

  plugin: WritingSystemPlugin

  constructor(leaf: WorkspaceLeaf, plugin: WritingSystemPlugin) {
    super(leaf);
    this.plugin = plugin
  }

  getViewType() {
    return VIEW_TYPE_PROJECT_LIST;
  }

  getDisplayText() {
    return 'Список глав';
  }

  getIcon() {
    return "scroll"
  }

  async onOpen() {
    const container = this.contentEl;
    container.empty();
    let projectListContainer = container.createEl("div", {cls: "project-list-container"})
    createProjectContent(projectListContainer, this.plugin, VIEW_TYPE_PROJECT_LIST)
  }

  async onClose() {}
}




export const activateProjectListView = async (plugin: WritingSystemPlugin) => {
    const { workspace } = plugin.app;
    let leaf: WorkspaceLeaf | null = null;
    const leaves = workspace.getLeavesOfType(VIEW_TYPE_PROJECT_LIST);
    if (leaves.length > 0) {
      leaf = leaves[0];
    } else {
      leaf = workspace.getLeftLeaf(false)
      await leaf?.setViewState({ type: VIEW_TYPE_PROJECT_LIST, active: true });
    }
    if (leaf) {
        workspace.revealLeaf(leaf)
    }
}












export const renderProjectList = (projectFiles: any[], projectName: string, container: HTMLElement, plugin: WritingSystemPlugin) => {
  let type = VIEW_TYPE_PROJECT_LIST
  let chapterList = document.createElement("div")
  chapterList.classList.add("chapter-list")

  let firstDropZone = chapterList.createEl("div", {cls: "dropzone", attr: {
    "data-index": 0
  }})

  addDropListeners(firstDropZone, projectFiles, projectName, container, plugin, type)

  projectFiles.forEach((item, index) => {
    let chapterEl = chapterList.createEl("div", {cls: "chapter-el", attr: {
      "data-path": item.file.path,
      "data-index": index
    }});
    

    let chapterTitle = chapterEl.createEl("div", {cls: "project-list-title" });
    let chapterMetadata = chapterEl.createEl("div", {cls: "project-list-metadata" });

    //chapterMetadata.createEl("span", { text: index + 1 + ". ", cls: "project-list-number" });
    let chapterName = chapterTitle.createEl("span", { text: item.file.basename, cls: "project-list-name" });


    chapterName.onblur = async (e) => {
      setTimeout(() => {
        updateFileNameFromElText(item.file, chapterName, plugin)
      }, 50)
    }

    chapterName.onkeydown = async (e) => {
      if (e.key == "Enter" || e.key == "Escape") {
        chapterName.blur()
      }
    }
    

    let wordsContainer = chapterMetadata.createEl("span", { cls: "project-list-words" });
    wordsContainer.createEl("span", { text: item.words.toString() + " слов" });

    let statusContainer = chapterMetadata.createEl("span", { cls: "project-list-status-container" });
    let status = item.status;
    if (Array.isArray(status)) {
      status = status[0];
    }
    let statusEl = statusContainer.createEl("span", { cls: "project-list-status-el" });
    if (status) {
      statusEl.setText(status)
    }


    statusEl.onclick = (e) => {
      e.stopPropagation()
      let statusMenu = createStatusMenu(plugin, item, statusEl)
      statusMenu.showAtMouseEvent(e)
    }

    updateStatusColor(status, plugin, statusEl)

      




    let activeFile = plugin.app.workspace.getActiveFile()
    if (activeFile && item.file.path == activeFile.path) {
      chapterEl.classList.add("is-active")
    }



    chapterEl.onclick = (e) => {
      let editable = chapterList.querySelector('.project-list-name[contentEditable="true"]')
      if (editable) { return}
      openChapterFile(item.file, chapterEl, plugin)
    }

    if (Platform.isDesktop) {
      chapterEl.oncontextmenu = (e) => {
        let cardMenu = createCardMenu(plugin, item.file, chapterEl, chapterName)
        cardMenu.showAtMouseEvent(e)
      }
    }

    addDragListeners(plugin, item.file, chapterEl, chapterName)


    let dropzone = chapterList.createEl("div", { cls: "dropzone", attr: {
      "data-index": index + 1
    } });
    addDropListeners(dropzone, projectFiles, projectName, container, plugin, type);
  });

  container.empty();
  createProjectHeader(container, projectName, type, plugin)
  container.appendChild(chapterList);
  return chapterList
}













