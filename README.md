# Winner Workbook — Business Idea Exercise Builder

A clean, standard-width web application that dynamically builds interactive exercises by parsing a templated Markdown source file (`templates/business-ideas.md`). Designed to be hosted on **GitHub Pages** with zero build steps or external dependencies.

👉 **Live Site:** [https://swanenko.github.io/winner-workbook/](https://swanenko.github.io/winner-workbook/)

---

## How It Works

1. On load, the app fetches and parses [`templates/business-ideas.md`](templates/business-ideas.md).
2. It generates interactive topic sections and form fields (`textarea`, `text`, `select`) with progress tracking and `localStorage` auto-save.
3. You can also inspect, edit, or upload a custom `.md` template directly in the browser via **Template Source**, or export your filled-out answers as a Markdown file.

### Default Source Template (`templates/business-ideas.md`)

Includes **4 Business Idea Topics** for a founder to fill out:
1. **Problem & Target Customer**
2. **Value Proposition & Solution**
3. **Business Model & Revenue**
4. **Validation & First 30 Days**

### Template Syntax

```markdown
# Workbook Title
> Short intro description shown in the header.

## 1. Topic Title
Optional guidance paragraph for this topic.

- [textarea] Question or prompt | Example placeholder | Helpful hint
- [text] Short single-line prompt | Placeholder | Hint
- [select: Option A, Option B, Option C] Choose one | Select an option | Hint
```

---

## Repository Structure

```text
winner-workbook/
├── .github/workflows/deploy.yml   # GitHub Pages deployment workflow
├── css/style.css                  # Responsive web app layout & print styles
├── js/parser.js                   # Markdown template parser
├── js/app.js                      # Exercise builder, autosave, export & template dialog
├── templates/business-ideas.md    # Templated source file with 4 business idea topics
├── index.html                     # Main application shell
└── README.md                      # Documentation
```
