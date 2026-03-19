# WP Maintenance Report Generator

A web-based tool to log monthly WordPress retainer work for multiple client websites and generate professional downloadable reports (PDF & DOCX).

---

## Project Structure

```
wp-maintenance/
├── index.html                  ← Entry point (shell + layout)
├── README.md                   ← This file
├── public/
│   └── wp_maintenance_template.xlsx   ← Downloadable data template
└── src/
    ├── styles/
    │   └── main.css            ← All CSS (variables, sidebar, cards, table, etc.)
    ├── utils/
    │   ├── fileParser.js       ← Excel/CSV parsing logic
    │   ├── pdfGenerator.js     ← PDF generation (jsPDF + autoTable)
    │   └── docxGenerator.js    ← DOCX generation (docx.js, matches client template)
    └── components/
        ├── sidebar.js          ← Sidebar: upload zone + client list rendering
        ├── pluginTable.js      ← Plugin update table (add/remove/toggle rows)
        ├── taskPanel.js        ← Additional maintenance tasks (checklist)
        └── app.js              ← Main controller: state, data collection, init
```

---

## How to Use

### Option 1 — Open directly in browser
Just double-click `index.html`. No build step required. All dependencies load from CDN.

### Option 2 — Serve locally (recommended)
```bash
# Python
python3 -m http.server 8080

# Node
npx serve .
```
Then open: `http://localhost:8080`

---

## Workflow

1. **Download the template** (`public/wp_maintenance_template.xlsx`)
2. Fill in your **Clients** and **Plugins** sheets
3. **Upload** the file via the sidebar
4. **Select a client** → plugins auto-load with current versions
5. **Toggle** which plugins you updated, enter new versions
6. Fill in **date, hours, WP version, notes**
7. Choose **PDF or DOCX** → click **Generate Report**

---

## Excel Template Format

### Sheet: `Clients`
| client_name | website_url | contact_email |
|---|---|---|
| My Client | example.com | admin@example.com |

### Sheet: `Plugins`
| client_name | plugin_name | current_version | category |
|---|---|---|---|
| My Client | Yoast SEO | 22.1 | SEO |
| My Client | Elementor | 3.18.0 | Builder |

> One row per plugin. Repeat `client_name` across rows.

---

## DOCX Output Format
The generated Word document exactly matches the provided client template:
- **Project Name** — centered, bold, underlined, 20pt
- **Month** label
- Section heading: *Website maintenance by upgrading plugin versions and WordPress version*
- **Date / Hours Worked / WordPress Version**
- **Plugin table**: Plugins Name | Old version | Current Version
- Additional tasks & notes (if filled)

---

## Dependencies (CDN)
| Library | Purpose |
|---|---|
| [jsPDF](https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js) | PDF generation |
| [jsPDF-AutoTable](https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js) | PDF tables |
| [docx.js](https://cdnjs.cloudflare.com/ajax/libs/docx/8.2.2/docx.umd.min.js) | DOCX generation |
| [SheetJS (xlsx)](https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js) | Excel/CSV parsing & template download |
| [Google Fonts](https://fonts.googleapis.com) | Syne, DM Mono, DM Sans |
