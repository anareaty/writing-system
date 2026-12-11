import { App, PluginSettingTab, setIcon, Setting } from "obsidian";
import WritingSystemPlugin from "./main";
import { SvgSuggestModal } from "./svgSuggestModal";
import { createColorMenu } from "./colorMenu";

export interface WritingSystemSettings {
    selectedProject: string;
	selectedFolder: string;
	projectProperty: string;
	wordCountProperty: string;
	wordCountEntriesProperty: string;
	statusProperty: string;
	descriptionProperty: string;
	defaultStatus: string;
	orderProperty: string;
	showFolderFullPath: boolean;
	writingFolderPath: string;
	statusIcons: Record<string, string>
	enablePP: boolean
	statuses: any[]
	kanbanGroupProperties: any[]
	kanbanGroupProperty: string
}

export const DEFAULT_SETTINGS: WritingSystemSettings = { 
	wordCountProperty: "Слов",
	wordCountEntriesProperty: "Слов по дням",
	statusProperty: "Статус",
	descriptionProperty: "Описание",
	defaultStatus: "идея",
	orderProperty: "order",
	projectProperty: "История",
	selectedProject: "",
	selectedFolder: "",
	writingFolderPath: "Писательство",
	showFolderFullPath: false,
	statusIcons: {
	  "идея": "lightbulb",
	  "черновик": "scroll", 
	  "редактура": "pen-box", 
	  "закончено": "check-square", 
	  "старая версия": "x-square"
	},
	enablePP: true,
	statuses: [],
	kanbanGroupProperties: ["Статус", "Акт", "Глава"],
	kanbanGroupProperty: "Глава"
}


export class WritingSystemSettingTab extends PluginSettingTab {
	plugin: WritingSystemPlugin;

	constructor(app: App, plugin: WritingSystemPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const {containerEl} = this;

		containerEl.empty();

		new Setting(containerEl)
			.setName('Свойство для подсчёта слов')
			.addText(text => text
				.setValue(this.plugin.settings.wordCountProperty)
				.onChange(async (value) => {
					this.plugin.settings.wordCountProperty = value;
					await this.plugin.saveSettings();
				}));


		new Setting(containerEl)
		.setName('Свойство для подсчёта слов по дням')
		.addText(text => text
			.setValue(this.plugin.settings.wordCountEntriesProperty)
			.onChange(async (value) => {
				this.plugin.settings.wordCountEntriesProperty = value;
				await this.plugin.saveSettings();
			}));

		
		new Setting(containerEl)
		.setName('Свойство статуса')
		.addText(text => text
			.setValue(this.plugin.settings.statusProperty)
			.onChange(async (value) => {
				this.plugin.settings.statusProperty = value;
				await this.plugin.saveSettings();
			}));


		new Setting(containerEl)
		.setName('Свойство описания')
		.addText(text => text
			.setValue(this.plugin.settings.descriptionProperty)
			.onChange(async (value) => {
				this.plugin.settings.descriptionProperty = value;
				await this.plugin.saveSettings();
			}));


		new Setting(containerEl)
		.setName('Свойство проекта')
		.addText(text => text
			.setValue(this.plugin.settings.projectProperty)
			.onChange(async (value) => {
				this.plugin.settings.projectProperty = value;
				await this.plugin.saveSettings();
			}));


		new Setting(containerEl)
		.setName('Папка для проектов')
		.addText(text => text
			.setValue(this.plugin.settings.writingFolderPath)
			.onChange(async (value) => {
				this.plugin.settings.writingFolderPath = value;
				await this.plugin.saveSettings();
			}));

		new Setting(containerEl)
		.setName('Использовать цвет статуса из Pretty properties')
		.addToggle(tgl => tgl
			.setValue(this.plugin.settings.enablePP)
			.onChange(async (value) => {
				this.plugin.settings.enablePP = value;
				await this.plugin.saveSettings();
			}));



		for (let status of this.plugin.settings.statuses) {
			let statusSetting = new Setting(containerEl)

			statusSetting.setName(status.name)

			

			if (status.iconId) {
				let iconEl = document.createElement("span")
				iconEl.setCssProps({
					"vertical-align": "middle",
					"margin-right": "4px",
					"margin-left": "4px"
				})
				setIcon(iconEl, status.iconId)
				statusSetting.nameEl.prepend(iconEl)
			}

			statusSetting.nameEl.setCssProps({
				"padding": "2px",
				"border-radius": "4px"
			})

			if (status.color) {
				statusSetting.nameEl.setCssProps({
					"background-color": "rgba(var(--color-" + status.color + "-rgb), 0.1)",
					"color": "var(--color-" + status.color + ")",
				})
				
			}

			

			
			statusSetting.addButton(btn => btn
				.setTooltip("Выбрать иконку")
				.setIcon("image")
				.onClick(() => {
					new SvgSuggestModal(this.plugin, status, this).open()
				})
			)

			statusSetting.addButton(btn => btn
				.setTooltip("Выбрать цвет")
				.setIcon("palette")
				.onClick((e) => {
					createColorMenu(this.plugin, e, status, this)
				})
			)

			statusSetting.addText(text => {
				text.setPlaceholder("Статус")
				.setValue(status.name)
				.onChange((value) => {
					let sameObj = this.plugin.settings.statuses.find(c => c.name == value)
					if (sameObj) {} else {
						status.name = value
						this.plugin.saveSettings()
					}
				})  
				text.inputEl.onblur = () => {
					this.display()
				}
			})


			statusSetting.addButton(btn => btn
				.setIcon("x")
				.onClick(() => {
					this.plugin.settings.statuses = this.plugin.settings.statuses.filter(c => c.name != status.name)
					this.plugin.saveSettings()
					this.display()
				})
			)
		}


		new Setting(containerEl)
			.setName('Добавить статус')
            .addButton(btn => btn
                .setIcon("plus")
                .onClick(() => {
                    let emptyObj = this.plugin.settings.statuses.find(c => c.name == "")
                    if (!emptyObj) {
                        let statusObj = {
                            name: "",
                            iconId: "",
                            color: ""
                        }
                        this.plugin.settings.statuses.push(statusObj)
                        this.plugin.saveSettings()
                        this.display()
                    }
                    
                })
            )





		
	}
}