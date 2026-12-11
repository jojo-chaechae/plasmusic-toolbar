#!/usr/bin/env node
// Prints how the widget would romanize a lyrics file, and which kanji it has no reading for.
//
//   node tools/romanize.mjs lyrics.txt
//
// The language is detected over the whole file, as the widget does for a song. LRC timestamps
// are ignored.

import fs from "fs"
import {loadWorker, KANJI} from "./romanize-worker.mjs"

if (process.argv.length !== 3) {
    console.error("usage: romanize.mjs lyrics.txt")
    process.exit(2)
}

const lines = fs.readFileSync(process.argv[2], "utf8").split(/\r?\n/)
    .map(line => line.replace(/^(\s*\[[^\]]*\])+/, "").trim()).filter(line => line)
const romanized = loadWorker()(lines)
const missing = new Map()

lines.forEach((line, i) => {
    console.log(`${line}\n    ${romanized[i] || "(unchanged)"}`)
    for (const word of romanized[i].match(KANJI) || []) missing.set(word, line)
})
console.log(`\nKanji without a reading: ${missing.size}`)
for (const [word, line] of missing) console.log(`  ${word}  in  ${line}`)
