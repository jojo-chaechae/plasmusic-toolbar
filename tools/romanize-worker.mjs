// Runs src/contents/ui/RomanizeWorker.js, the script the widget actually uses, outside Plasma.
//
// Qt.include() evaluates every library in the worker's own global scope, so this does the same:
// two libraries declaring the same name overwrite each other here exactly as in the widget.

import fs from "fs"
import path from "path"
import vm from "vm"
import {fileURLToPath} from "url"

const UI = path.join(path.dirname(fileURLToPath(import.meta.url)), "../src/contents/ui")

function source(name) {
    return fs.readFileSync(path.join(UI, name), "utf8").replace(/^\s*\.(pragma|import)\b.*$/gm, "")
}

export const KANJI = /[㐀-䶿一-鿿豈-﫿々〆]+/g

export function loadWorker() {
    let reply = null
    const context = vm.createContext({
        console,
        WorkerScript: {sendMessage: message => { reply = message }},
        Qt: {include: name => vm.runInContext(source(name), context, {filename: name})}
    })
    vm.runInContext(source("RomanizeWorker.js"), context, {filename: "RomanizeWorker.js"})

    // Same contract as the widget: one entry per line, empty where nothing was transliterated.
    return lines => {
        reply = null
        context.WorkerScript.onMessage({id: 1, lines})
        return Array.from(reply.lines)
    }
}
