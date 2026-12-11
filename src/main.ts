import { Plugin, TFile } from 'obsidian';
import { DEFAULT_SETTINGS, WritingSystemSettings, WritingSystemSettingTab } from './settings';
import { registerWordCount } from './wordcount';
import { activateDateStatTableView, DateStatTableView, VIEW_TYPE_DATE_STAT_TABLE } from './views/date_stat_table_view';
import { activateProjectListView, ProjectListView, VIEW_TYPE_PROJECT_LIST } from './views/project_list_view';
import { activateProjectCardsView, ProjectCardsView, VIEW_TYPE_PROJECT_CARDS } from './views/project_cards_view';
import { updateSelectedFile } from './utils';
import { activateProjectKanbanView, ProjectKanbanView, VIEW_TYPE_PROJECT_KANBAN } from './views/project_kanban_view';

// Remember to rename these classes and interfaces!



export default class WritingSystemPlugin extends Plugin {
	settings: WritingSystemSettings;
	wordCountTimer: number
	//lastEditedFile: TFile | null
	recentlyEditedFiles: Set<TFile>

	async onload() {
		await this.loadSettings();
		this.addSettingTab(new WritingSystemSettingTab(this.app, this));
		
		registerWordCount(this)

		this.registerView(
			VIEW_TYPE_DATE_STAT_TABLE,
			(leaf) => new DateStatTableView(leaf, this)
		)

		this.registerView(
			VIEW_TYPE_PROJECT_LIST,
			(leaf) => new ProjectListView(leaf, this)
		)

		this.registerView(
			VIEW_TYPE_PROJECT_CARDS,
			(leaf) => new ProjectCardsView(leaf, this)
		)

		this.registerView(
			VIEW_TYPE_PROJECT_KANBAN,
			(leaf) => new ProjectKanbanView(leaf, this)
		)


		this.registerEvent(
			this.app.workspace.on("layout-change", async () => {
				updateSelectedFile(this)
			})
		);

		this.registerEvent(
			this.app.workspace.on("file-open", async () => {
				updateSelectedFile(this)
			})
		);

		

		this.addCommand({
			id: "activate-date-stat-table-view",
			name: "Open wordcount table",
			callback: () => {
				activateDateStatTableView(this)
			}
		})

		this.addCommand({
			id: "activate-project-list-view",
			name: "Open project list",
			callback: () => {
				activateProjectListView(this)
			}
		})

		this.addCommand({
			id: "activate-project-cards-view",
			name: "Open project cards",
			callback: () => {
				activateProjectCardsView(this)
			}
		})

		this.addCommand({
			id: "activate-project-kanban-view",
			name: "Open project kanban",
			callback: () => {
				activateProjectKanbanView(this)
			}
		})
	}

	onunload() {
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}
	async saveSettings() {
		await this.saveData(this.settings);
	}
}




