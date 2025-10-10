let fileContent = ""
let lines = []

window.addEventListener("load", () => {
    const savedData = localStorage.getItem("fileData")
    if (savedData) {
        const parsed = JSON.parse(savedData)
        fileContent = parsed.fileContent || ""
        lines = parsed.lines || []
        if (fileContent && lines.length > 0) {
            renderPreview("", true)
            document.querySelector(".preview").classList.remove("display-none")
            document.getElementById("insert-text").classList.remove("display-none")
            document.getElementById("break-options").classList.remove("display-none")
        }
    }
})

window.addEventListener("message", async event => {
    if (!event?.data) return
    if (event.data.type === "SELECT_ANNOTATION" || event.data.type === "CURRENT_LINE_INDEX") {
        document.getElementById("insert-text").dataset.lineId = event.data.lineId
    }
})

document.getElementById("upload-file").addEventListener("click", () => {
    document.querySelector(".file-upload").classList.toggle("display-none")
})

document.getElementById("file-input").addEventListener("change", (event) => {
    const file = event.target.files[0]
    const preview = document.querySelector(".preview")
    preview.innerHTML = ""
    
    if (!file) {
        preview.classList.remove("display-none")
        preview.innerHTML = "No file selected"
        document.getElementById("insert-text").classList.add("display-none")
        document.getElementById("break-options").classList.add("display-none")
        fileContent = ""
        return
    }

    if (!file.name.endsWith(".txt") && !file.name.endsWith(".xml")) {
        preview.innerHTML = "Please upload a valid .txt or .xml file"
        document.getElementById("break-options").classList.add("display-none")
        fileContent = ""
        return
    }

    preview.classList.remove("display-none")
    document.getElementById("insert-text").classList.remove("display-none")

    const reader = new FileReader()
    reader.onload = function (e) {
        fileContent = e.target.result
        document.getElementById("break-options").classList.remove("display-none")
        renderPreview("")
    }
    reader.readAsText(file)
    document.querySelector(".file-upload").classList.add("display-none")
})

document.getElementById("break-tag").addEventListener("input", () => {
    renderPreview(document.getElementById("break-tag").value.trim())
})

function renderPreview(tagInput, fromStorage = false) {
    const previewElement = document.querySelector(".preview")

    if (!fromStorage) {
        if (!fileContent) return
        let regexParts = ["\\r?\\n"]
        if (tagInput) {
            const tags = tagInput.split(",").map(t => t.trim()).filter(Boolean)
            tags.forEach(t => regexParts.push(t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
        }
        const regex = new RegExp(regexParts.join("|"), "g")
        lines = fileContent.split(regex).map(line => line.trim()).filter(line => line !== "")
    }

    const formatted = lines.map((line, i) => {
        const safeLine = line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        return `<div class="preview-line" data-line="${i}">
                    <span class="line-number">${i + 1}</span>
                    <span class="line-content">${safeLine}</span>
                </div>`
    }).join("")

    previewElement.innerHTML = formatted
    localStorage.setItem("fileData", JSON.stringify({ fileContent, lines }))

    document.querySelectorAll(".preview-line").forEach((div) => {
        div.addEventListener("click", () => {
            document.querySelectorAll(".preview-line").forEach(d => d.classList.remove("selected"))
            div.classList.add("selected")
        })
    })

    document.getElementById("insert-text").addEventListener("click", () => {
        const selected = document.querySelector(".preview-line.selected")
        if (!selected) return

        const lineText = selected.querySelector(".line-content").textContent
        const lineIndex = Number(document.getElementById("insert-text").dataset.lineId)
        if (isNaN(lineIndex)) return

        window.parent?.postMessage({
            type: "UPDATE_LINE_TEXT",
            lineIndex: lineIndex,
            text: lineText
        }, "*")

        lines.splice(Number(selected.dataset.line), 1)
        renderPreview("", true)
    })
}