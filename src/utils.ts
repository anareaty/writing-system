import { Menu, Notice, Platform, setIcon, setTooltip, TFile, TFolder, WorkspaceLeaf } from "obsidian";
import WritingSystemPlugin from "./main";
import { renderProjectCards, VIEW_TYPE_PROJECT_CARDS } from "./views/project_cards_view";
import { PromptModal, SelectFolderModal, SelectProjectModal } from "./modals";
import { renderProjectList, VIEW_TYPE_PROJECT_LIST } from "./views/project_list_view";
import { renderProjectKanban, VIEW_TYPE_PROJECT_KANBAN } from "./views/project_kanban_view";
import { DESTRUCTION } from "dns";

export const arraymove = (arr: any[], fromIndex: number, toIndex: number) => {
  var element = arr[fromIndex];
  arr.splice(fromIndex, 1);
  arr.splice(toIndex, 0, element);
};


export const updateFileNameFromElText = (file: TFile, el: HTMLElement, plugin: WritingSystemPlugin) => {
  let newName = el.innerText.trim()
  if (newName) {
    let newPath = ""
    let parentPath = file.parent?.path
    if (parentPath == "/") {
      newPath = newName + "." + file.extension
    } else {
      newPath = parentPath + "/" + newName + "." + file.extension
    }
    plugin.app.fileManager.renameFile(file, newPath) 
  }
  el.contentEditable = "false"
}






export const getProjectName = (plugin: WritingSystemPlugin) => {
  let projectPath = plugin.settings.selectedProject
  let projectName

  if (projectPath) {
    let projectFile = plugin.app.vault.getAbstractFileByPath(projectPath)
    if (projectFile instanceof TFile) {
      projectName = projectFile.basename
    } else {
      projectName = "Выбранный проект не существует"
    }
  } else {
    projectName = "Проект не выбран"
  }
  return projectName
}


export const getProjectFiles = (plugin: WritingSystemPlugin) => {
  let projectPath = plugin.settings.selectedProject
  let projectProp = plugin.settings.projectProperty
  let projectFiles = []
  let files = plugin.app.vault.getMarkdownFiles();
  
  for (let file of files) {
    let cache = plugin.app.metadataCache.getFileCache(file);
    if (cache) {
      let fm = cache.frontmatter;
      if (fm) {
        if (fm[projectProp] && file.parent?.path.startsWith(plugin.settings.selectedFolder)) {
          let projectLink = fm[projectProp];
          let projectLinkpath = projectLink.replace("[[", "").replace("]]", "").replace(/(.*?)(\|.*)/, "$1");
          let projectLinkDest = plugin.app.metadataCache.getFirstLinkpathDest(projectLinkpath, "");

          if (projectLinkDest instanceof TFile) {
            let path = projectLinkDest.path;
            if (path == projectPath) {
              let orderProperty = plugin.settings.orderProperty || "order"
              let order = fm[orderProperty]
              if (!order)
                order = 0;

              let status = fm["Статус"]
              let words = fm[plugin.settings.wordCountProperty]

              if (!words) {
                words = 0
              }

              let description = fm["Описание"] || ""


              let kanbanGroup = fm[plugin.settings.kanbanGroupProperty] || ""

              let fileData = {
                file,
                order,
                status,
                words,
                description,
                kanbanGroup
              };
              projectFiles.push(fileData);
            }
          }
        }
      }
    }
  }

  
  projectFiles.sort((a, b) => {
    if (a.order < b.order) {
      return -1;
    } else if (a.order < b.order) {
      return 1;
    } else
      return 0;
  });

  return projectFiles

}









export const addDropListeners = (
  dropzone: HTMLElement, 
  projectFiles: any[], 
  projectName: string, 
  container: HTMLElement, 
  plugin: WritingSystemPlugin,
  renderViewType: string
) => {
  
    let cardSelector = ""
    if (renderViewType == VIEW_TYPE_PROJECT_CARDS) {
      cardSelector = ".chapter-card"
    } else if (renderViewType == VIEW_TYPE_PROJECT_LIST) {
      cardSelector = ".chapter-el"
    } else if (renderViewType == VIEW_TYPE_PROJECT_KANBAN) {
      cardSelector = ".chapter-kanban-card"
    }
    
    dropzone.addEventListener("dragenter", (e: DragEvent) => {
      let target = e.target
      if (target instanceof HTMLElement) {
        target.classList.add("dragged-over");
        if (e.dataTransfer) {e.dataTransfer.dropEffect = 'move'}
        
      }
    });

    dropzone.addEventListener("dragleave", (e: DragEvent) => {
      let target = e.target
      if (target instanceof HTMLElement) {
        target.classList.remove("dragged-over");
        target.setCssStyles({"height": ""})
      }
    });


    
    dropzone.addEventListener("dragover", (e: DragEvent) => {
      e.preventDefault()
      
    });
    

    dropzone.addEventListener("drop", async(e: DragEvent) => {
      e.preventDefault()

      
      let target = e.target
      if (target instanceof HTMLElement) {
        target.classList.remove("dragged-over");

        let draggedEl = container.querySelector(".is-dragged")
        if (draggedEl instanceof HTMLElement) {
          let dragIndex = draggedEl.getAttribute("data-index")
          let dropIndex = target.getAttribute("data-index")

          if (dragIndex && dropIndex) { 
            let dragIndexNum = Number(dragIndex)
            let dropIndexNum = Number(dropIndex)

            if (dragIndexNum != dropIndexNum && dropIndexNum != dragIndexNum + 1) {

              if (dragIndexNum < dropIndexNum) {
                dropIndexNum = dropIndexNum - 1
              }

              arraymove(projectFiles, dragIndexNum, dropIndexNum)

              for (let index = 0; index < projectFiles.length; index++) {
                let item = projectFiles[index]
                projectFiles[index].order = index
                plugin.app.fileManager.processFrontMatter(item.file, fm => {
                  let orderProperty = plugin.settings.orderProperty || "order"
                  fm[orderProperty] = index + 1
                })
              }

              let chapterCards = renderProjectContent(projectFiles, projectName, container, plugin, renderViewType);

              if (Number(dropIndex) == projectFiles.length || Number(dragIndex) < Number(dropIndex)) {
                dropIndex = (Number(dropIndex) - 1).toString()
              }

              
              let dropped = chapterCards?.querySelector(cardSelector + '[data-index="' + dropIndex + '"]')

              
              if (dropped instanceof HTMLElement) {
                
                dropped.classList.add("just-dropped")
                setTimeout(() => {
                  dropped.classList.remove("just-dropped")
                }, 500)
              }
            }
          }
        }
      }
    });
}








export const createProject = async (projectName: string, container: HTMLElement, plugin: WritingSystemPlugin, renderViewType: string) => {
  let writingFolderPath = plugin.settings.writingFolderPath
  
  
  
  let writingFolder = plugin.app.vault.getAbstractFileByPath(writingFolderPath)

  if (writingFolder instanceof TFolder) {

    let projectFolderPath = writingFolderPath + "/" + projectName

    let projectFolder = plugin.app.vault.getAbstractFileByPath(projectFolderPath)

    if (projectFolder instanceof TFolder) {
      // do nothing
    } else {
      projectFolder = await plugin.app.vault.createFolder(projectFolderPath)
    }

    if (projectFolder instanceof TFolder) {
      let projectPath = projectFolderPath + "/" + projectName + ".md"
      let projectFile = plugin.app.vault.getAbstractFileByPath(projectPath)

      if (projectFile instanceof TFile) {
        new Notice("Файл " + projectPath + " уже существует")
      } else {

        let template = ""

        let projectTemplatePath = "_/templates/notes/writing/История - шаблон.md"

        let projectTemplateFile = plugin.app.vault.getAbstractFileByPath(projectTemplatePath)

        if (projectTemplateFile instanceof TFile) {
          template = await plugin.app.vault.cachedRead(projectTemplateFile)
        }



        projectFile = await plugin.app.vault.create(projectPath, template)

        if (projectFile instanceof TFile) {

          let viewLeaf = plugin.app.workspace.getLeavesOfType(renderViewType)[0]
          if (viewLeaf instanceof WorkspaceLeaf) {
            let viewContainer = viewLeaf.view.containerEl
            if (viewContainer instanceof HTMLElement) {
              let sideDock = viewContainer.closest(".mod-sidedock")
              if (sideDock) {
                let leaf = plugin.app.workspace.getLeaf()
                leaf.openFile(projectFile)
              }
            }
          }

          plugin.settings.selectedProject = projectFile.path
          plugin.settings.selectedFolder = ""
          await plugin.saveSettings()
          createProjectContent(container, plugin, renderViewType)
        }
      } 
    }

    
    

  } else new Notice("Папка " + writingFolderPath + " не существует")
}











export const createChapter = async (chapterName: string, container: HTMLElement, plugin: WritingSystemPlugin, renderViewType: string) => {
  let chapterFolderPath = plugin.settings.selectedFolder
  let projectPath = plugin.settings.selectedProject

  if (!chapterFolderPath) {
    
    if (projectPath && projectPath.contains("/")) {
      chapterFolderPath = projectPath.replace(/(.*)(\/)([^\/]+)/, "$1")
    } else {
      chapterFolderPath = ""
    }
  }

  let chapterPath = chapterName + ".md"

  if (chapterFolderPath) {
    chapterPath = chapterFolderPath + "/" + chapterPath
  }

  let template = ""
  let chapterTemplatePath = "_/templates/notes/writing/Сцена - шаблон.md"
  let chapterTemplateFile = plugin.app.vault.getAbstractFileByPath(chapterTemplatePath)
  if (chapterTemplateFile instanceof TFile) {
    template = await plugin.app.vault.cachedRead(chapterTemplateFile)
  }

  let chapterFile = await plugin.app.vault.create(chapterPath, template)

  let projectLink = ""
  if (projectPath) {
    let projectFile = plugin.app.vault.getAbstractFileByPath(projectPath)
    if (projectFile instanceof TFile) {
      projectLink = plugin.app.fileManager.generateMarkdownLink(projectFile, "")
      projectLink = projectLink.replace("]]", "|" + projectFile.basename + "]]")
    }
  }

  

  const applyPropsAndUpdate = async() => {
    await plugin.app.fileManager.processFrontMatter(chapterFile, fm => {
      fm[plugin.settings.projectProperty] = projectLink
      fm[plugin.settings.wordCountProperty] = 0;
      fm[plugin.settings.orderProperty] = 0;

      let statusProperty = plugin.settings.statusProperty
      //@ts-ignore
      let statusPropertyObject = plugin.app.metadataTypeManager.getPropertyInfo(statusProperty.toLowerCase())
      let statusPropertyType = statusPropertyObject?.widget || statusPropertyObject?.type || "unknown"
      let status: string | string[] = plugin.settings.defaultStatus

      if (statusPropertyType == "multitext") {
        status = [status]
      }

      fm[plugin.settings.statusProperty] = status;
    })

    setTimeout(async () => {
      createProjectContent(container, plugin, renderViewType)
    }, 250)
  }

  applyPropsAndUpdate()

  //Repeat to override templater
  setTimeout(async () => {
    applyPropsAndUpdate()
  }, 1000)

  

  if (chapterFile instanceof TFile) {


    let viewLeaf = plugin.app.workspace.getLeavesOfType(renderViewType)[0]
      if (viewLeaf instanceof WorkspaceLeaf) {
        let viewContainer = viewLeaf.view.containerEl
        if (viewContainer instanceof HTMLElement) {
          let sideDock = viewContainer.closest(".mod-sidedock")
          if (sideDock) {
            let leaf = plugin.app.workspace.getLeaf()
            leaf.openFile(chapterFile)
          }
        }
      }
    
  }


}



export const createProjectContent = (container: HTMLElement, plugin: WritingSystemPlugin, type: string) => {
  let projectName = getProjectName(plugin)
  let projectFiles = getProjectFiles(plugin)
  renderProjectContent(projectFiles, projectName, container, plugin, type);
}


export const renderProjectContent = (projectFiles: any[], projectName: string, container: HTMLElement, plugin: WritingSystemPlugin, type: string) => {
  if (type == VIEW_TYPE_PROJECT_CARDS) {
    return renderProjectCards(projectFiles, projectName, container, plugin);
  } else if (type == VIEW_TYPE_PROJECT_LIST) {
    return renderProjectList(projectFiles, projectName, container, plugin);
  } else if (type == VIEW_TYPE_PROJECT_KANBAN) {
    return renderProjectKanban(projectFiles, projectName, container, plugin);
  }
}



export const updateSelectedFile = async (plugin: WritingSystemPlugin) => {
  let cardSelectors = [".chapter-card", ".chapter-el"]

  for (let cardSelector of cardSelectors) {
    let chapterCards = document.querySelectorAll(cardSelector)
    let activeFile = plugin.app.workspace.getActiveFile()

    for (let chapterCard of chapterCards) {
      let chapterPath = chapterCard.getAttribute("data-path")
      if (activeFile && chapterPath == activeFile.path) {
        chapterCard.classList.add("is-active")
      } else {
        chapterCard.classList.remove("is-active")
      }
    }
  }
  
}








export const openChapterFile = (file: TFile, chapterEl: HTMLElement, plugin: WritingSystemPlugin) => {
  let leaf

  if (Platform.isDesktop) {
    leaf = plugin.app.workspace.getLeaf()
  } else {
    leaf = plugin.app.workspace.getMostRecentLeaf() || plugin.app.workspace.getLeaf()
  }

  leaf.openFile(file)

  let selectedEls = chapterEl.querySelectorAll(".is-active")
  for (let el of selectedEls) {
    el.classList.remove("is-active")
  }

  chapterEl.classList.add("is-active")
}







export const createStatusMenu = ( 
  plugin: WritingSystemPlugin,
  item: any,
  statusEl: HTMLElement,
  chapterEl?: HTMLElement,
  openFileButton?: HTMLElement

) => {

  let statuses = plugin.settings.statuses.map(s => s.name)
  statuses.unshift("без статуса")
  
  let statusMenu = new Menu()

  for (let status of statuses) {
    statusMenu.addItem(i => {
      i.setTitle(status)
      .setChecked(status == statusEl.innerText)
      .onClick(async(evt) => {
        await plugin.app.fileManager.processFrontMatter(item.file, fm => {
          //@ts-ignore
          let statusPropertyObject = plugin.app.metadataTypeManager.getPropertyInfo(plugin.settings.statusProperty.toLowerCase())
          let statusPropertyType = statusPropertyObject?.widget || statusPropertyObject?.type || "unknown"
          if (status == "без статуса") {
            item.status = null
            fm[plugin.settings.statusProperty] = null;
          } else if (statusPropertyType == "multitext") {
            item.status = [status]
            fm[plugin.settings.statusProperty] = [status];
          } else {
            item.status = status
            fm[plugin.settings.statusProperty] = status;
          }
        })

        statusEl.setText(status)
        updateStatusColor(status, plugin, statusEl, chapterEl, openFileButton)
      })
    })
  }

  return statusMenu
}






export const updateStatusColor = (
  status: string,
  plugin: WritingSystemPlugin,
  statusEl: HTMLElement,
  chapterEl?: HTMLElement,
  openFileButton?: HTMLElement
) => {
  let statusObj = plugin.settings.statuses.find(st => st.name == status)
      
  if (statusObj?.color) {
    statusEl.setCssProps({
      "color": "var(--color-" + statusObj?.color + ")"
    })
    openFileButton?.setCssProps({
      "color": "var(--color-" + statusObj?.color + ")"
    })
    chapterEl?.setCssProps({
      "background-color": "rgba(var(--color-" + statusObj?.color + "-rgb), 0.1)",
      "border-color": "rgba(var(--color-" + statusObj?.color + "-rgb), 0.2)",
    })
  } else {
    statusEl.setCssProps({
      "color": ""
    })
    openFileButton?.setCssProps({
      "color": ""
    })
    chapterEl?.setCssProps({
      "background-color": "",
      "border-color": "",
    })
  }
}











export const createProjectHeader = (container: HTMLElement, projectName: string, type: string, plugin: WritingSystemPlugin) => {
  let projectNameEl = container.createEl("h5", {text: projectName})
  let selectProjectButton = projectNameEl.createEl("button")

  setIcon(selectProjectButton, "chevron-down")
  setTooltip(selectProjectButton, "Выбрать проект")

  selectProjectButton.classList.add("bare-button")
  selectProjectButton.classList.add("select-button")
  selectProjectButton.onclick = () => {
    new SelectProjectModal(container, plugin, type).open()
  }

  let plusProjectButton = projectNameEl.createEl("button")
  setIcon(plusProjectButton, "plus")
  plusProjectButton.classList.add("bare-button")
  setTooltip(plusProjectButton, "Новый проект")
  
  plusProjectButton.onclick = () => {
    new PromptModal(container, plugin, "project", type).open()
  }

  let plusChapterButton = projectNameEl.createEl("button");
  setIcon(plusChapterButton, "file-plus");
  setTooltip(plusChapterButton, "Новая глава");
  plusChapterButton.classList.add("bare-button");
  plusChapterButton.onclick = () => {
    new PromptModal(container, plugin, "chapter", type).open();
  };


  let refreshButton = projectNameEl.createEl("button")
  setIcon(refreshButton, "rotate-cw")
  refreshButton.classList.add("bare-button")
  refreshButton.onclick = () => {
    createProjectContent(container, plugin, type);
  }


  let folderPath = plugin.settings.selectedFolder

  let folderName = folderPath.replace(/(.*\/)([^\/]+)/, "$2")
  if (!folderName) folderName = "Все папки"

  let folderEl = container.createEl("div", {text: folderName})
  folderEl.classList.add("project-cards-folder")
  let selectFolderButton = folderEl.createEl("button")

  setIcon(selectFolderButton, "chevron-down")

  selectFolderButton.classList.add("bare-button")
  selectFolderButton.classList.add("select-button")

  selectFolderButton.onclick = () => {
    new SelectFolderModal(container, plugin, type).open()
  }
}







export const addDragListeners = (
  plugin: WritingSystemPlugin,
  file: TFile, 
  chapterEl: HTMLElement, 
  chapterName: HTMLElement, 
  descText?: HTMLElement
) => {


  chapterEl.setAttribute("draggable", "true");

  chapterEl.addEventListener("dragstart", (e) => {
    let target = e.target;
    if (target instanceof HTMLElement) {
      target.classList.add("is-dragged");
      if (e.dataTransfer) { 
        e.dataTransfer.effectAllowed = 'move' 
        let dragGhost = document.body.createEl("div", {text: file.basename, cls: "drag-ghost"})
        e.dataTransfer.setDragImage(dragGhost, 0, 0);
      }
    }
  });


  if (Platform.isMobile) {
    let moved = false
    let x = 0
    let y = 0

    chapterEl.addEventListener("drag", (e) => {
      if (moved) return
      if (x == 0 && y == 0) {
        x = e.pageX
        y = e.pageY
      } else {
        if (x != e.pageX || y != e.pageY) {
          moved = true
        }
        x = e.pageX
        y = e.pageY
      }
    });

    chapterEl.addEventListener("dragend", (e) => {
      if (!moved) {
        let cardMenu = createCardMenu(plugin, file, chapterEl, chapterName, descText)
        cardMenu.showAtMouseEvent(e)
      } 

      moved = false
      x = 0
      y = 0
    });
  }




  chapterEl.addEventListener("dragend", (e) => {
    let target = e.target;
    if (target instanceof HTMLElement) {
      target.classList.remove("is-dragged");
    }
  });
}




export const createCardMenu = (
  plugin: WritingSystemPlugin, 
  file: TFile, 
  chapterEl: HTMLElement, 
  chapterName: HTMLElement, 
  descText?: HTMLElement) => {
    
  let cardMenu = new Menu()
  
  cardMenu.addItem(item => item
    .setTitle("Открыть файл")
    .onClick(() => {
      openChapterFile(file, chapterEl, plugin)
    })
  )
  
  cardMenu.addItem(item => item
    .setTitle("Переименовать")
    .onClick(() => {
      chapterName.contentEditable = "true"
      chapterName.focus()
      document.getSelection()?.modify("move", "forward", "documentboundary")
    })
  )

  if (descText instanceof HTMLElement) {
    cardMenu.addItem(item => item
      .setTitle("Редактировать описание")
      .onClick(() => {
        descText.contentEditable = "true"
        descText.focus()
        document.getSelection()?.modify("move", "forward", "documentboundary")
      })
    )
  }

  return cardMenu

}