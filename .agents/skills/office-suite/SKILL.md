---
name: office-suite
description: Complete Office productivity skill for creating, editing, converting, and automating Word (DOCX), PDF, Excel (XLSX/CSV), PowerPoint (PPTX), and Google Workspace (Docs, Sheets, Slides, Drive) files.
---

# Complete Office Suite Skill

Use this skill whenever the user asks to create, edit, format, convert, analyze, or automate office documents, spreadsheets, presentations, PDFs, or Google Workspace files.

---

## 1. Tooling & Library Selection

Choose the right tool based on whether the target is a local file or a cloud Google Workspace resource:

| Format / Platform | Recommended Tools / Libraries | Notes |
| --- | --- | --- |
| **Word (`.docx`)** | `python-docx` (Python), `docx` (Node.js), `pandoc`, `libreoffice --headless` | Use `python-docx` for structured generation/editing; `libreoffice --headless --convert-to pdf` for rendering. |
| **PDF (`.pdf`)** | `pypdf` / `pymupdf` (`fitz`), `pdfplumber`, `reportlab`, `weasyprint`, `pdftoppm` | Use `pdfplumber` for table/text extraction, `reportlab` or HTML→`weasyprint` for polished PDFs, `pypdf` for merge/split/rotate. |
| **Excel (`.xlsx`, `.csv`)** | `openpyxl`, `pandas`, `xlsxwriter` | Use `openpyxl` for formulas, formatting, charts, and editing existing workbooks; `pandas` for data analysis and CSV/XLSX transforms. |
| **PowerPoint (`.pptx`)** | `python-pptx`, `libreoffice --headless` | Use `python-pptx` for slide creation, layouts, charts, tables, and speaker notes. |
| **Google Workspace** | `gdocs`, `gsheets`, `gslides`, `gdrive` CLIs (in `/opt/antigravity/bin`) | Only use when the corresponding Google Workspace plugin is connected. |

---

## 2. Word Documents (`.docx`)

### Best Practices
- **Styles & Hierarchy:** Use built-in heading styles (`Heading 1`, `Heading 2`, `Heading 3`) rather than manual font sizing so navigation panes and TOCs work.
- **Tables:** Always set column widths explicitly and apply a clean table style or header shading.
- **Images:** Constrain width (`Inches(6.0)` max for standard margins) to prevent page overflow.
- **Conversion:** Convert `.docx` to `.pdf` with:
  ```bash
  libreoffice --headless --convert-to pdf input.docx --outdir ./output/
  ```

---

## 3. Spreadsheets (`.xlsx` / `.csv`)

### Best Practices
- **Formulas over Hardcoded Values:** Write Excel formulas (`=SUM(B2:B10)`, `=AVERAGE(...)`, `=XLOOKUP(...)`) instead of pre-computing totals in Python.
- **Number Formatting:** Apply explicit formats (`$#,##0.00`, `0.0%`, `yyyy-mm-dd`).
- **Auto-fit Columns:** Set column widths based on max content length + padding (e.g., `max_len + 4`, capped around `50`).
- **Freeze Panes & Filters:** Freeze the header row (`ws.freeze_panes = "A2"`) and enable auto-filter on data tables.
- **Verification:** When formulas are used, recalculate/verify by converting to PDF or inspecting values, ensuring no `#REF!`, `#DIV/0!`, `#VALUE!`, or `#NAME?` errors.

---

## 4. Presentations (`.pptx`)

### Best Practices
- **Slide Dimensions:** Default to 16:9 widescreen (`Inches(13.333)` × `Inches(7.5)`).
- **Visual Hierarchy:** Keep slides scannable—max 3–5 bullet points per slide, concise phrases, generous whitespace.
- **Consistent Theme:** Define a small palette (primary, accent, neutral background, dark text) and consistent font family.
- **Data Visuals:** Prefer native `python-pptx` charts or clean tables over walls of text.
- **Visual QA:** Convert `.pptx` → `.pdf` via LibreOffice and render pages with `pdftoppm -png -r 150` to inspect layout, text overlap, and clipping.

---

## 5. PDFs (`.pdf`)

### Common Workflows
- **Extract Text / Tables:** Use `pdfplumber` for structured tables and `pymupdf` (`fitz`) for fast text/image extraction.
- **Merge / Split / Rotate:** Use `pypdf` (`PdfReader`, `PdfWriter`).
- **Create from Scratch:**
  - For data-driven reports/invoices: HTML + CSS → `weasyprint` (or Playwright/Chromium headless print-to-PDF).
  - For programmatic vector layouts: `reportlab`.

---

## 6. Google Workspace (`gdocs`, `gsheets`, `gslides`, `gdrive`)

- Check that the required plugin is connected before running any CLI.
- Use `gdrive` to search, list, upload, download, or share files.
- Use `gdocs`, `gsheets`, and `gslides` for reading and updating cloud documents, spreadsheets, and presentations.
- For large local-to-cloud migrations, generate `.docx`/`.xlsx`/`.pptx` locally and upload/convert via `gdrive`.

---

## 7. Verification Checklist

Before delivering any generated or edited office file:
1. **File opens cleanly** without corruption or schema warnings.
2. **No formula errors** (`#REF!`, `#DIV/0!`, `#VALUE!`, `#NAME?`) in spreadsheets.
3. **No text clipping or overlap** in `.pptx` or `.pdf` (verify by converting/rendering to images if layout-critical).
4. **Correct output path** inside the user's workspace.
