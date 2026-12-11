# Winner Workbook 📓

An interactive, aesthetic digital workbook designed for daily momentum, focus, and mindset calibration. Built as a zero-dependency static web application hosted on **GitHub Pages**.

👉 **Live Site:** [https://swanenko.github.io/winner-workbook/](https://swanenko.github.io/winner-workbook/)

---

## 🎯 The Exercise: Write Into the Row Continuing the Phrase

In personal coaching, momentum building, and high-performance psychology (such as Nathaniel Branden's sentence-completion practice), one of the most effective exercises is **phrase-completion**:

1. A sentence stem initiates a thought (*"When I encounter friction today, I will choose to..."*).
2. You write your instinctive response **directly into the lined row continuing the phrase**.
3. The lines flow across authentic ruled notebook paper, providing a calm, tactile writing experience.

### Preloaded Sentence Stems:
1. **"Today, my standard of excellence is..."**
2. **"When I encounter friction or resistance, I will choose to..."**
3. **"One bold action that moves the needle today is..."**
4. **"I feel most energized and unstoppable when..."**
5. **"The limiting story I refuse to entertain today is..."**
6. **"Tonight, I will look in the mirror and be proud because..."**

You can also add custom sentence stems or choose from a bank of pre-made momentum stems with one click.

---

## ✨ Features

- **Authentic Lined Paper Aesthetic**: Ruled notebook lines with a subtle margin guideline, perfectly spaced to match typography line-heights.
- **Seamless Inline Continuation**: Begin typing immediately where the sentence stem ends, with fluid wrapping across ruled rows.
- **Automatic Browser Persistence**: Your responses auto-save to `localStorage` as you type. Revisit previous days using the integrated date picker.
- **Print / PDF Ready**: Custom `@media print` stylesheet that strips UI buttons and formats the page into an elegant printable workbook sheet.
- **Export to Markdown**: One-click copy or download of your session formatted in clean Markdown.
- **4 Paper Themes**:
  - *Classic Linen* (Warm journal cream paper)
  - *Crisp White* (Modern clean minimal)
  - *Night Slate* (Dark mode for evening reflection)
  - *Sage Mint* (Calm restorative green)
- **Zero Dependencies**: Pure HTML5, modern CSS, and vanilla ES JavaScript. Fast, lightweight, and works offline.

---

## 🚀 Setting Up GitHub Pages

This repository includes a preconfigured GitHub Actions workflow (`.github/workflows/deploy.yml`) for automated deployments.

### To activate GitHub Pages on your repository:

1. Push this repository to GitHub:
   ```bash
   git add .
   git commit -m "feat: initial release of Winner Workbook on GitHub Pages"
   git push -u origin main
   ```
2. Navigate to your repository on GitHub:
   - Go to **Settings** > **Pages** (under "Code and automation" in the left sidebar).
   - Under **Build and deployment** > **Source**, select **GitHub Actions**.
3. The included GitHub Action will automatically build and publish your workbook to:
   `https://swanenko.github.io/winner-workbook/`

*(Alternatively, you can select "Deploy from a branch", choose `main` / `/ (root)`, and save.)*

---

## 📁 Repository Structure

```
winner-workbook/
├── .github/
│   └── workflows/
│       └── deploy.yml    # Automatic GitHub Pages deployment workflow
├── css/
│   └── style.css         # Lined paper grid, responsive layout, themes, print styles
├── js/
│   └── app.js            # Phrase continuation logic, localStorage autosave, export
├── index.html            # Main interactive workbook worksheet
└── README.md             # Project documentation and setup guide
```

---

## 📝 License

MIT License. Designed with focus for high performers and daily reflection.
