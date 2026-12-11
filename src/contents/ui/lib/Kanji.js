.pragma library
.import "UniDicData.js" as UniDic
.import "JMDictData.js" as JMDict

// A deliberately small Japanese word-reading dictionary.
//
// Kanji readings depend on the word they occur in, so this is keyed by words
// rather than individual characters. Longer entries win; unknown text is
// left in place for Kana.romanize() to render without guessing.

var OVERRIDES = {
    "知らず": "しらず",
    "擦り": "すり",
    "減らした": "へらした",
    "残された": "のこされた",
    "見せず": "みせず",
    "隠した": "かくした",
    "閉じて": "とじて",
    "美しさ": "うつくしさ",
    "美しい": "うつくしい",
    "言われた": "いわれた",
    "ありがとうございます": "ありがとうございます",
    "おめでとう": "おめでとう",
    "大丈夫": "だいじょうぶ",
    "大切": "たいせつ",
    "本当に": "ほんとうに",
    "本当": "ほんとう",
    "分からない": "わからない",
    "知らない": "しらない",
    "忘れない": "わすれない",
    "変わらない": "かわらない",
    "何年": "なんねん",
    "名前": "なまえ",
    "名": "な",
    "世界": "せかい",
    "今日": "きょう",
    "明日": "あした",
    "昨日": "きのう",
    "時間": "じかん",
    "人生": "じんせい",
    "気持ち": "きもち",
    "愛してる": "あいしてる",
    "愛": "あい",
    "恋": "こい",
    "心": "こころ",
    "夢": "ゆめ",
    "空": "そら",
    "夜": "よる",
    "朝": "あさ",
    "人": "ひと",
    "君": "きみ",
    "僕": "ぼく",
    "私": "わたし",
    "何": "なに",
    "誰": "だれ",
    "歌": "うた",
    "声": "こえ",
    "光": "ひかり",
    "星": "ほし",
    "涙": "なみだ",
    "道": "みち",
    "手": "て",
    "目": "め",
    "言葉": "ことば",
    "言う": "いう",
    "行く": "いく",
    "来る": "くる",
    "見る": "みる",
    "思う": "おもう",
    "好き": "すき",
    "生きる": "いきる",
    "知る": "しる",
    "笑う": "わらう",
    "泣く": "なく",
    "時": "とき",
    "日本": "にほん",
    "出会う": "であう",
    // 来る is irregular: its stem is read differently in each form.
    "来ない": "こない",
    "来なか": "こなか",
    "来い": "こい",
    "来た": "きた",
    "来て": "きて",
    "来ま": "きま"
}

// UniDic wins over JMdict where both have a word.
var WORDS = {}
for (var generatedWord in JMDict.WORDS) WORDS[generatedWord] = JMDict.WORDS[generatedWord]
for (var uniDicWord in UniDic.WORDS) WORDS[uniDicWord] = UniDic.WORDS[uniDicWord]
for (var overrideWord in OVERRIDES) WORDS[overrideWord] = OVERRIDES[overrideWord]

// A trie keeps lookup proportional to the length of the text being matched,
// rather than proportional to the size of the dictionary at every character.
var TRIE = {}
for (var word in WORDS) {
    var node = TRIE
    for (var characterIndex = 0; characterIndex < word.length; ++characterIndex) {
        var character = word.charAt(characterIndex)
        if (node[character] === undefined) node[character] = {}
        node = node[character]
    }
    node.reading = WORDS[word]
}

// The dictionaries mostly list verbs and adjectives in their plain form, while lyrics inflect
// them: 走る is listed, 走れ and 走って are not. The kanji keep their reading throughout, so the
// plain form minus its ending gives a stem (走 = はし) that is valid when one of the inflections
// of that ending follows. The lookaheads keep particles from passing for inflections: 空かない is
// a form of 空く, 空から is 空 + から.
var NEGATIVE = "(?=[なさしれせずぬんね])"
var INFLECTIONS = {
    "く": "か" + NEGATIVE + "|き|け|こ(?=う)|い(?=[てた])",
    "ぐ": "が" + NEGATIVE + "|ぎ|げ|ご(?=う)|い(?=[でだ])",
    "す": "さ" + NEGATIVE + "|し|せ|そ(?=う)",
    "つ": "た" + NEGATIVE + "|ち|て|と(?=う)|っ(?=[てたちと])",
    "ぬ": "な" + NEGATIVE + "|ね|に(?=[たまゆ])|の(?=う)|ん(?=[でだ])",
    "ぶ": "ば" + NEGATIVE + "|び|べ|ぼ(?=う)|ん(?=[でだ])",
    "む": "ま" + NEGATIVE + "|み|め|も(?=う)|ん(?=[でだ])",
    "る": "ら" + NEGATIVE + "|り|れ|ろ(?=う)|っ(?=[てたちと])",
    "う": "わ" + NEGATIVE + "|い|え|お(?=う)|っ(?=[てたちと])",
    "い": "く|か(?=[っろ])|け(?=れ)|さ|そ(?=う)|す(?=ぎ)"
}
// Verbs such as 見る drop る altogether, so their stem is followed by the suffix itself.
var ICHIDAN_SUFFIX = "[てたられず]|ろ|よ(?=う)|な(?=[いかくがきけらさ])|ま(?=[すしせ])|さ(?=せ)|ち(?=ゃ)"
var ICHIDAN_STEM = /[いきしちにひみりぎじぢびぴえけせてねへめれげぜでべぺ]$/
var ENDS_IN_KANA = /[\u3041-\u3096]$/
var HAS_KANJI = /[\u3400-\u9fff\uf900-\ufaff]/
// 一つ, 二つ… are counters, not verbs in -つ.
var NUMERAL = /^[一二三四五六七八九十幾]$/

for (var ending in INFLECTIONS) INFLECTIONS[ending] = new RegExp("^(?:" + INFLECTIONS[ending] + ")")
ICHIDAN_SUFFIX = new RegExp("^(?:" + ICHIDAN_SUFFIX + ")")

function _addStem(word, reading) {
    var ending = word.charAt(word.length - 1)
    if (INFLECTIONS[ending] === undefined || reading.charAt(reading.length - 1) !== ending) return
    var stem = word.slice(0, -1)
    if (!HAS_KANJI.test(stem) || NUMERAL.test(stem)) return

    var node = TRIE
    for (var i = 0; i < stem.length; ++i) {
        var character = stem.charAt(i)
        if (node[character] === undefined) node[character] = {}
        node = node[character]
    }
    if (node.stems === undefined) node.stems = {}
    if (node.stems[ending] === undefined) node.stems[ending] = reading.slice(0, -1)
}

// The first source to provide a stem wins. JMdict spells long vowels out, which a reading cut
// off at its ending needs, so it goes before UniDic here.
for (var stemOverride in OVERRIDES) _addStem(stemOverride, OVERRIDES[stemOverride])
for (var jmDictVerb in JMDict.WORDS) _addStem(jmDictVerb, JMDict.WORDS[jmDictVerb])
for (var uniDicVerb in UniDic.WORDS) _addStem(uniDicVerb, UniDic.WORDS[uniDicVerb])

// Returns the reading of a stem given the text that follows it, or null if that text does not
// inflect it.
function _stemReading(stem, stems, rest) {
    // 行く is the one verb in -く with a っ form: 行って is いって, not 行う's おこなって.
    if (stem === "行" && /^っ/.test(rest)) return "い"
    for (var ending in INFLECTIONS) {
        if (stems[ending] !== undefined && INFLECTIONS[ending].test(rest)) return stems[ending]
    }
    var ichidan = stems["る"]
    if (ichidan !== undefined && ICHIDAN_STEM.test(ichidan)
            && (ENDS_IN_KANA.test(stem) || ICHIDAN_SUFFIX.test(rest))) return ichidan
    return null
}

// UniDic also lists bare inflected stems such as 行っ, 飛ん and 思い出し. The た or て after them
// belongs to the same word.
function _continues(last, next) {
    return last === "っ" || (last === "ん" && /[でだ]/.test(next))
        || (ENDS_IN_KANA.test(last) && /[たて]/.test(next))
}

function toKana(text) {
    var out = ""
    for (var i = 0; i < text.length; ) {
        var match = null
        var matchLength = 0
        var stemMatch = null
        var stemLength = 0
        var node = TRIE
        for (var j = i; j < text.length; ++j) {
            node = node[text.charAt(j)]
            if (node === undefined) break
            if (node.reading !== undefined) {
                match = node.reading
                matchLength = j - i + 1
            }
            if (node.stems !== undefined) {
                var stemReading = _stemReading(text.substring(i, j + 1), node.stems, text.substring(j + 1))
                if (stemReading !== null) {
                    stemMatch = stemReading
                    stemLength = j - i + 1
                }
            }
        }
        if (stemMatch !== null && stemLength >= matchLength) {
            // No space after a stem: its inflection follows.
            out += " " + stemMatch
            i += stemLength
        } else if (match !== null) {
            // Keep readings as separate kana runs so Kana can still apply
            // particle rules, especially は and を.
            out += " " + match
            i += matchLength
            if (!_continues(text.charAt(i - 1), text.charAt(i))) out += " "
        } else {
            out += text.charAt(i)
            i += 1
        }
    }
    return out
}
