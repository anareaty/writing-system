import { ItemView, TFile, WorkspaceLeaf } from 'obsidian';
import WritingSystemPlugin from 'src/main';

export const VIEW_TYPE_DATE_STAT_TABLE = 'date-stat-table-view';

export class DateStatTableView extends ItemView {

  plugin: WritingSystemPlugin

  constructor(leaf: WorkspaceLeaf, plugin: WritingSystemPlugin) {
    super(leaf);
    this.plugin = plugin
  }

  getViewType() {
    return VIEW_TYPE_DATE_STAT_TABLE;
  }

  getDisplayText() {
    return 'Wordcount by date';
  }

  async onOpen() {
    const container = this.contentEl;
    container.empty();
    container.createEl('h4', { text: 'Wordcount by date' });
    renderStats(container, this.plugin)
  }

  async onClose() {
    // Nothing to clean up.
  }
}


export const activateDateStatTableView = async (plugin: WritingSystemPlugin) => {
    const { workspace } = plugin.app;
    let leaf: WorkspaceLeaf | null = null;
    const leaves = workspace.getLeavesOfType(VIEW_TYPE_DATE_STAT_TABLE);
    if (leaves.length > 0) {
      leaf = leaves[0];
    } else {
      leaf = workspace.getLeaf(false)
      await leaf?.setViewState({ type: VIEW_TYPE_DATE_STAT_TABLE, active: true });
    }
    if (leaf) {
        workspace.revealLeaf(leaf)
    }
}


const renderStats = (container: HTMLElement, plugin: WritingSystemPlugin) => {

    let dateStats: any = {}
    let files = plugin.app.vault.getFiles()

    for (let file of files) {
        let cache = plugin.app.metadataCache.getFileCache(file)
        if (cache) {
            let fm = cache.frontmatter

            if (fm) {
                if (fm.entries) {
                    for (let date in fm.entries) {
                        let stats = fm.entries[date]
                        if (stats && stats.start && stats.end) {
                            let wordcount = stats.end - stats.start
                            if (!dateStats[date]) {
                                dateStats[date] = 0
                            }
                            dateStats[date] = dateStats[date] + wordcount
                        }
                    }
                }
            }
        }
    }

    createTable(dateStats, container)
}






const createTable = (dateStats: any, container: HTMLElement) => {
  let table = document.createElement('table');
  let tableBody = document.createElement('tbody');

  let dates = Object.keys(dateStats).sort()

  for (let date of dates) {
    let row = document.createElement('tr');

    let rowData = [date, dateStats[date]]

    for (let cellData of rowData) {
        let cell = document.createElement('td');
        cell.appendChild(document.createTextNode(cellData));
        row.appendChild(cell);
    }

    tableBody.appendChild(row);
  }


  table.appendChild(tableBody);
  container.appendChild(table);
}



