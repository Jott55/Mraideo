const saveButton = document.getElementById("savebutton")
const display = document.getElementById("jscode-display")
const editor = document.getElementById("jscode-editor")
const foldersDiv = document.querySelectorAll(".folders")
const codeContainer = document.querySelectorAll(".code-block")
let currentButtonFile = null
let currentFile = null

function handleFolderButton(button) {
    if (currentButtonFile === button) {
        console.log("current file")
        return
    }

    if (currentButtonFile) {
        currentButtonFile.classList.remove("folder-current")
    } else {
        codeContainer.forEach(block => {
            block.classList.remove("none")
        })
    }

    currentButtonFile = button
    button.classList.add("folder-current")
    getCode(button.value)
}

function createButtons(array) {
    return array.map(item =>
        `<button class="folder" value="${item}" onclick="handleFolderButton(this)">${item}</button>`
    )
}

async function getFolders() {
    const folders_array = JSON.parse(await (await fetch("/folders")).text())
    const buttons = createButtons(folders_array).join(' ')

    foldersDiv.forEach(folder => {
        folder.innerHTML = buttons
    })
}

async function getCode(file) {
    const data = await fetch('/' + file)
    const text = await data.text()
    editor.value = text
    display.innerHTML = parseTextToHtml(text)
    currentFile = file
}

async function saveCode() {
    const code_text = editor.value
    if (!code_text) return

    await fetch("/save", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            file: currentFile,
            text: code_text
        })
    })
}


const _tokens = [];
let _word = ""


function createToken(kind, word) {
    return {
        kind: kind, // word: any, symbol: any non word, lt: <, gt: >, string: ".*"
        word: word
    }
}
function checkCharKind(ch) {
    if (ch === '<') return "lt"
    if (ch === '>') return "gt"
    if (ch === ' ' || ch === '\n' || ch === '\r' || ch === '.' || ch === ',' || ch === '=') return "symbol"
    // if (ch === '"') return "string-red"
    // if (ch === '\'') return "string-green"
    // if (ch === '\`') return "string-blue"
    return null
}
function checkCharToken(ch) { // return token
    const kind = checkCharKind(ch)
    if (kind) {
        return {
            kind: kind,
            word: ch
        }
    }
    
    return null
}


function parseString(text, index, char_symbol) { // returns word, index in end of word
    let i = index + 1
    if (i >= text.length) return null
    let _word = char_symbol
    let ch = text.charAt(i)
    let ignore = 0;
    while (i < text.length && (ch !== char_symbol)) {
        parseSpecialTokens(token)

        if (ch === '\\' && i + 1 < text.length) {
            i++;
            ch = text.charAt(i)
            _word += ch
        }

        i++
        ch = text.charAt(i)
    }

    if (ch === char_symbol) {
        _word += ch
    } else {
        let first = 0;
        while (_word.charAt(first) !== '\n' && first < _word.length) first++;
        const ind = index + first - 1 // removing all the added chars
        _word = _word.substring(0, first)
        return { word: _word, i: ind }
    }
    console.log(_word)

    return { word: _word, i }
}


function parseSpecialTokens(token) {
    if (token) {
        switch (charToken.kind) {
            case "string-red":
            case "string-green":
            case "string-blue":
                {
                    if (_word.length > 0) {
                        _tokens.push(createToken("word", _word))
                        _word = ""
                    }
                    const pString = parseString(text, i, charToken.word)
                    charToken.word = pString.word
                    i = pString.i
                    _tokens.push(charToken)
                }
                break;
            default:
                if (_word.length > 0) {
                    _tokens.push(createToken("word", _word))
                    _word = ""
                }
                _tokens.push(charToken)
                break
        }

        return
    }
    _word += ch
}

function parseTextToHtml(text) {
    for (let i = 0; i < text.length; i++) {
        const ch = text.charAt(i)

        let charToken = checkCharToken(ch)
        parseSpecialTokens(charToken)
        // if (charToken) {
        //     switch (charToken.kind) {
        //         case "string-red":
        //         case "string-green":
        //         case "string-blue":
        //             {
        //                 if (word.length > 0) {
        //                     _tokens.push(createToken("word", word))
        //                     word = ""
        //                 }
        //                 const pString = parseString(text, i, charToken.word)
        //                 charToken.word = pString.word
        //                 i = pString.i
        //                 _tokens.push(charToken)
        //             }
        //             break;
        //         default:
        //             if (word.length > 0) {
        //                 _tokens.push(createToken("word", word))
        //                 word = ""
        //             }
        //             _tokens.push(charToken)
        //             break
        //     }

        //     continue
        // }
    }
    _tokens.push(createToken("word", _word))
    _word = ""

    const html = _tokens.map(token => {
        switch (token.kind) {
            case "lt":
                return "&lt;"
            case "gt":
                return "&gt;"

            case "string-red":
                return `<span class="red">${token.word}</span>`

            case "string-green":
                return `<span class="green">${token.word}</span>`

            case "string-blue":
                return `<span class="blue">${token.word}</span>`
            case "symbol":
            case "word":
            default:
                return token.word
        }
    }).join('')
    // console.log(html)
    return html
}

saveButton.onclick = () => {
    saveCode()
}

editor.oninput = () => {
    display.innerHTML = parseTextToHtml(editor.value)
}
editor.onscroll = () => {
    display.scrollTop = editor.scrollTop
    display.scrollLeft = editor.scrollLeft
}

function main() {
    getFolders()
    getCode("./editor.css")
}

main()