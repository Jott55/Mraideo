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
    display.scrollTop = editor.scrollTop
    display.scrollLeft = editor.scrollLeft
    currentFile = file
    localStorage.setItem("current_file", file)
}

async function saveCode() {
    const code_text = editor.value
    if (!code_text || !currentFile) return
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
    window.location.reload();
}

let _ThisWordIsFunction = false;

const _tokens = [];
let _word = ""


function createToken(kind, word) {
    return {
        kind: kind, // word: any | trash: no meaning | lt: < | gt: > | string: ", ', ` | var: const, let, var
        word: word
    }
}
function checkCharKind(ch) {
    if (ch === '<') return "lt"
    if (ch === '>') return "gt"
    if (ch === ' ' || ch === '\n' || ch === '\r') return "trash"
    if (ch === ',' || ch === '=' || ch === '.') return "symbol"
    if (ch === '"' || ch === '\'' || ch === '`') return "string"
    if (ch === '(' ) return "parenthesis"
    if (ch === ')')  return "parenthesis"
    if (ch === '{' || ch === '}') return "curlys"
    if (ch === '[' || ch === ']') return "brats"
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

function isStringChar(ch) {
    switch (ch) {
        case '"':
        case '\n':
            return false

    }
    return true
}




function parseWords(word) {
    if (word === "const") return createToken("var", word)
    if (word === "let") return createToken("var", word)
    if (word === "var") return createToken("var", word)
    
    if (word === "function") { _ThisWordIsFunction = true; return createToken("void", word) }
    if (word === "async" || word === "null") return createToken("void", word)
    if (_ThisWordIsFunction) {_ThisWordIsFunction = false; return createToken("sig", word)}
    if (word === "return") return createToken("ret", word)
    if (word === "if" || word === "else") return createToken("cond", word)

    return createToken("word", word)
}

function createSpanColor(name, word) {
    return `<span class="${name}">${word}</span>`
}

function parseTextToHtml(text) {
    for (let i = 0; i < text.length; i++) {
        const ch = text.charAt(i)

        let charToken = checkCharToken(ch)
        if (charToken) {
            if (word.length > 0) {
                const wToken = parseWords(word)
                tokens.push(wToken)
                word = ''
            }
            tokens.push(charToken)
            continue
        }

        word += ch
    }
    _tokens.push(createToken("word", _word))
    _word = ""

    const html = _tokens.map(token => {
        switch (token.kind) {
            case "lt":
                return createSpanColor("red" ,"&lt;")
            case "gt":
                return createSpanColor("red", "&gt;")
            case "parenthesis":
                return createSpanColor("red", token.word)
            case "curlys":
                return createSpanColor("green", token.word)
            case "brats":
                return createSpanColor("blue", token.word)
            case "string":
                return createSpanColor("red", token.word)
            case "var":
                return createSpanColor("blue", token.word)
            case "void":
                return createSpanColor("green", token.word)
            case "sig":
                return createSpanColor("blue", token.word)
            case "cond":
                return createSpanColor("purple", token.word)
            case "symbol":
                return createSpanColor("red", token.word)
            case "method":
                return createSpanColor("yellow", token.word)
            case "ret":
                return createSpanColor("purple", token.word)
            case "trash":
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
    currentFile = localStorage.getItem("current_file")
    if (currentFile) {
        getCode(currentFile)
    }

}

main()