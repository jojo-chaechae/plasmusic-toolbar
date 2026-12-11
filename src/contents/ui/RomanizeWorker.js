// WorkerScript files are plain JavaScript. They cannot use QML's .import
// syntax, so the libraries are assembled with Qt.include() and handed to each
// other under the names their .import directives would give them.
//
// Everything included here shares one global scope: top-level names must be
// unique across the libraries, or be captured before the next include.
Qt.include("lib/Hangul.js")
var Hangul = {hasHangul: hasHangul, romanize: romanize}

Qt.include("lib/Kana.js")
var Kana = {hasKana: hasKana, romanize: romanize}

Qt.include("lib/PinyinData.js")
var Data = {
    BLOCK_START: BLOCK_START,
    BLOCK_END: BLOCK_END,
    MAX_PHRASE: MAX_PHRASE,
    CHARS: CHARS,
    PHRASES: PHRASES
}
Qt.include("lib/Pinyin.js")
var Pinyin = {hasHan: hasHan, romanize: romanize}

Qt.include("lib/UniDicData.js")
var UniDic = {WORDS: WORDS}
Qt.include("lib/JMDictData.js")
var JMDict = {WORDS: WORDS}
Qt.include("lib/Kanji.js")
var Kanji = {toKana: toKana}

Qt.include("lib/Romanize.js")

WorkerScript.onMessage = function(message) {
    WorkerScript.sendMessage({
        id: message.id,
        lines: romanizeLines(message.lines).lines
    })
}
