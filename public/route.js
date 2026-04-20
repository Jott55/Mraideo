const express = require("express")
const fs = require("fs")
const app = express()
const port = 3000

function sanitizePath(path) {
    return path.replaceAll("..", "")
}


app.use(express.static("./public"))  
app.use(express.json())


app.post("/save", (req, res) => {
    if (!req.body.file || !req.body.text ) {
        res.sendStatus(400)
        return;
    }

    const obj = {
        file: sanitizePath(req.body.file),
        text: req.body.text,
    }
    console.log(obj)


    fs.writeFile(`./public/${obj.file}`, obj.text, () => {
        console.log("File saved!")
    })
    res.sendStatus(200)
})

app.get("/folders", (req, res) => {
    fs.readdir("./public", (err, files) => {
        if (err) {
            console.error(err)
            res.sendStatus(404)
            return
        }

        res.send(JSON.stringify(files))
    })
})

app.listen(port, () => {
    console.log(`App starting at port: http://localhost:${port}/`)
})