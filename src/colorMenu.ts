import { Menu, MenuItem, SettingTab } from "obsidian";
import WritingSystemPlugin from "src/main";




export const createColorMenu = (plugin: WritingSystemPlugin, e: MouseEvent, status: any, settingTab: SettingTab) => {
    let colors = [
        "default",
        "red",
        "orange",
        "yellow",
        "green",
        "cyan",
        "blue",
        "purple",
        "pink"
    ];

  
    let menu = new Menu();

    for (let color of colors) {
        menu.addItem((item: MenuItem) => {
            item.setIcon("square");
            let listColor = ""

            if (color == "default") {
                listColor = ""
            } else {
                listColor = color
            }

            //@ts-ignore
            item.iconEl.style =
                "color: transparent; background-color: " + "rgb(var(--color-" + listColor + "-rgb))" + ";";
            item.setTitle(color)
            .onClick((e) => {
                status.color = listColor
                plugin.saveSettings()
                settingTab.display()
            })

            item.setChecked(status.color == listColor)
            if (color == "default") {
                item.setChecked(status.color == listColor || !status.color)
            }
        });
    }

    
    menu.showAtMouseEvent(e)
}
