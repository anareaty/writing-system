import { ItemView, TFile, TFolder, Notice, WorkspaceLeaf, setIcon, setTooltip, SuggestModal, Setting, Modal, Menu, Platform } from 'obsidian';
import WritingSystemPlugin from 'src/main';
import { PromptModal, SelectFolderModal, SelectProjectModal } from 'src/modals';
import { addDragListeners, addDropListeners, arraymove, createProjectContent, createProjectHeader, createStatusMenu, getProjectFiles, getProjectName, openChapterFile, updateFileNameFromElText, updateStatusColor } from 'src/utils';
//import { setTimeout } from 'timers/promises';




export const VIEW_TYPE_PROJECT_CARDS = 'project-cards-view';



export class ProjectCardsView extends ItemView {

  plugin: WritingSystemPlugin

  constructor(leaf: WorkspaceLeaf, plugin: WritingSystemPlugin) {
    super(leaf);
    this.plugin = plugin
  }

  getViewType() {
    return VIEW_TYPE_PROJECT_CARDS;
  }

  getDisplayText() {
    return 'Доска карточек';
  }

  getIcon() {
    return "layout-grid"
  }

  async onOpen() {
    const container = this.contentEl;
    container.empty();
    let projectCardsContainer = container.createEl("div", {cls: "project-cards-container"})
    createProjectContent(projectCardsContainer, this.plugin, VIEW_TYPE_PROJECT_CARDS)
  }

  async onClose() {}
}




export const activateProjectCardsView = async (plugin: WritingSystemPlugin) => {
    const { workspace } = plugin.app;
    let leaf: WorkspaceLeaf | null = null;
    const leaves = workspace.getLeavesOfType(VIEW_TYPE_PROJECT_CARDS);
    if (leaves.length > 0) {
      leaf = leaves[0];
    } else {
      leaf = workspace.getLeaf(false)
      await leaf?.setViewState({ type: VIEW_TYPE_PROJECT_CARDS, active: true });
    }
    if (leaf) {
        workspace.revealLeaf(leaf)
    }
}







export const renderProjectCards = (projectFiles: any[], projectName: string, container: HTMLElement, plugin: WritingSystemPlugin) => {
  let type = VIEW_TYPE_PROJECT_CARDS
  let chapterCards = document.createElement("div")
  chapterCards.classList.add("chapter-cards")

  let firstDropZone = chapterCards.createEl("div", {cls: "dropzone dropzone-cards", attr: {
    "data-index": 0
  }})

  addDropListeners(firstDropZone, projectFiles, projectName, container, plugin, type)

  projectFiles.forEach((item, index) => {
    let chapterCard = chapterCards.createEl("div", {cls: "chapter-card", attr: {
      "data-path": item.file.path,
      "data-index": index
    }});
    

    let chapterTitle = chapterCard.createEl("div", {cls: "project-cards-title" });
    let chapterDesc = chapterCard.createEl("div", { cls: "project-cards-desc" });
    let chapterMetadata = chapterCard.createEl("div", {cls: "project-cards-metadata" });


    let descText = chapterDesc.createEl("div", { cls: "description-text"})

    descText.innerText = item.description || "" 

    chapterDesc.ondblclick = () => {
      descText.contentEditable = "true"
      descText.focus()
      document.getSelection()?.modify("move", "forward", "documentboundary")
    }

    descText.onblur = (e) => {
      item.description = descText.innerText.trim()
      plugin.app.fileManager.processFrontMatter(item.file, (fm) => {
        fm["Описание"] = descText.innerText.trim()
      })
      descText.contentEditable = "false"
    }


    descText.onkeydown = async (e) => {
      if (e.key == "Escape") {
        descText.blur()
      }
    }

    //chapterTitle.createEl("span", { text: index + 1 + ". ", cls: "project-cards-number" });

    let chapterName = chapterTitle.createEl("span", { text: item.file.basename, cls: "project-cards-name"});


    chapterName.ondblclick = () => {
      chapterName.contentEditable = "true"
      chapterName.focus()
      document.getSelection()?.modify("move", "forward", "documentboundary")
    }

    chapterName.onblur = async (e) => {
      updateFileNameFromElText(item.file, chapterName, plugin)
    }

    chapterName.onkeydown = async (e) => {
      if (e.key == "Enter" || e.key == "Escape") {
        chapterName.blur()
      }
    }


    
    

    let wordsContainer = chapterMetadata.createEl("span", { cls: "project-cards-words" });
    wordsContainer.createEl("span", { text: item.words.toString() + " слов" });

    let statusContainer = chapterMetadata.createEl("span", { cls: "project-cards-status-container" });
    let status = item.status;
    if (!status) status = "без статуса"

    if (Array.isArray(status)) {
      status = status[0];
    }
    let statusEl = statusContainer.createEl("span", { cls: "project-cards-status-el" });
    if (status) {
      statusEl.setText(status)
    }


    statusEl.onclick = (e) => {
      e.stopPropagation()
      let statusMenu = createStatusMenu(plugin, item, statusEl, chapterCard, openFileButton)
      statusMenu.showAtMouseEvent(e)
    }





    let openFileButton = chapterTitle.createEl("button", {cls: "card-open-file-button"})
    setIcon(openFileButton, "arrow-up-right")
    openFileButton.onclick = () => {
      openChapterFile(item.file, chapterCard, plugin)
    }


    updateStatusColor(status, plugin, statusEl, chapterCard, openFileButton)
      


    let activeFile = plugin.app.workspace.getActiveFile()
    if (activeFile && item.file.path == activeFile.path) {
      chapterCard.classList.add("is-active")
    }


    


    
    addDragListeners(plugin, item.file, chapterCard, chapterName, descText)

    let dropzone = chapterCards.createEl("div", { 
      cls: "dropzone dropzone-cards", 
      attr: {
      "data-index": index + 1
    } });

    addDropListeners(dropzone, projectFiles, projectName, container, plugin, type);
  });

  container.empty();
  createProjectHeader(container, projectName, type, plugin)
  container.appendChild(chapterCards);
  return chapterCards
}




























