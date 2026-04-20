const saveButton = document.getElementById("savebutton")
const display = document.getElementById("jscode-display")
const editor = document.getElementById("jscode-editor")
const foldersDiv = document.querySelectorAll(".folders")
const codeContainer = document.querySelectorAll(".code-block")
let currentFile = null


function handleFolderButton(button) {
    if (currentFile === button) {
        console.log("current file")
        return
    }
    
    if (currentFile) {
        currentFile.classList.remove("folder-current")
    } else {
        codeContainer.forEach(block => {
            block.classList.remove("none")
        })
    }
    
    currentFile = button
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
    const data = await fetch('/'+file)
    const text = await data.text()
    editor.value = text
    display.innerHTML = parseTextToHtml(text)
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
            file: "route.js",
            text: code_text
        })
    })
}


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
    if (ch === '"') return "string"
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

function parseString(text, index) { // returns word, index in end of word
    let i = index+1
    if (i >= text.length) return null

    let word = "\""
    let ch = text.charAt(i)
    
    while(i < text.length && isStringChar(ch)) {
        word += ch

        i++
        ch = text.charAt(i)
    }
    if (ch === '"') {
        word += ch
    }
    console.log(word)
    return {word, i} 
}

function parseTextToHtml(text) {
    const tokens = [];
    let word = ""
    for (let i = 0; i < text.length; i++) {
        const ch = text.charAt(i)

        let charToken = checkCharToken(ch)
        if (charToken) {
            switch (charToken.kind) 
            {
            case "string":
                const pString = parseString(text, i)
                charToken.word = pString.word
                i = pString.i
                tokens.push(charToken)
                break;
            default:
                if (word.length > 0) {
                    tokens.push(createToken("word", word))
                    word = ""
                }
                tokens.push(charToken)
                break
            }

            continue
        } 

        word += ch
    }
    tokens.push(createToken("word", word))
    word = ""

    const html = tokens.map(token => {
        switch (token.kind) {
            case "lt":
                return "&lt;"
            case "gt":
                return "&gt;"
            case "string":
                return `<span class="red">${token.word}</span>`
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