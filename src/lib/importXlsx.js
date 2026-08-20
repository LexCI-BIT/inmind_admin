import * as XLSX from 'xlsx';
import { KINDS } from './importSpec';

/**
 * Excel gives dates back as Date objects (with cellDates) or as whatever the
 * cell format renders. Both are normalised to YYYY-MM-DD here so validation
 * only ever sees one shape.
 */
function normaliseCell(value) {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    // SheetJS builds date cells at LOCAL midnight, so the local getters are the
    // ones that return the date the school actually typed. Reading the UTC
    // parts instead shifts every date back a day in any timezone east of UTC —
    // 2011-04-18 became 2011-04-17 when this was first written.
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(value).trim();
}

/**
 * Builds and downloads the .xlsx template: header row plus one example row.
 *
 * school_code, and where the import is scoped also grade and section, are
 * pre-filled with the real values — they are locked context, not something
 * the admin should be retyping and getting wrong.
 */
export function downloadTemplate(kindKey, { schoolCode, grade, section } = {}) {
  const spec = KINDS[kindKey];
  const headers = spec.columns.map((c) => c.label);
  const fixed = {
    school_code: schoolCode,
    grade,
    section,
  };
  const example = spec.columns.map((c) => fixed[c.key] ?? c.example);

  const sheet = XLSX.utils.aoa_to_sheet([headers, example]);
  sheet['!cols'] = headers.map((h) => ({ wch: Math.max(14, h.length + 2) }));

  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, spec.label);

  const suffix = [grade, section].filter(Boolean).join('-');
  const name = suffix
    ? spec.templateName.replace(/\.xlsx$/, `-${suffix}.xlsx`)
    : spec.templateName;
  XLSX.writeFile(book, name);
}

/**
 * Parses an uploaded .xlsx/.csv into plain row objects keyed by the spec's
 * column keys. Returns { rows, missingColumns, extraColumns } so the preview
 * can explain a mis-shaped file instead of silently importing blanks.
 */
export async function parseFile(file, kindKey) {
  const spec = KINDS[kindKey];
  const buffer = await file.arrayBuffer();
  const book = XLSX.read(buffer, { cellDates: true });

  const sheetName = book.SheetNames[0];
  if (!sheetName) throw new Error('That file has no sheets in it.');

  const grid = XLSX.utils.sheet_to_json(book.Sheets[sheetName], {
    header: 1,
    blankrows: false,
    defval: '',
  });

  if (grid.length === 0) throw new Error('That sheet is empty.');

  const header = (grid[0] ?? []).map((h) => String(h ?? '').trim().toLowerCase());
  const expected = spec.columns.map((c) => c.label.toLowerCase());

  const missingColumns = spec.columns
    .filter((c) => !header.includes(c.label.toLowerCase()))
    .map((c) => c.label);
  const extraColumns = header.filter((h) => h && !expected.includes(h));

  const indexOf = new Map();
  spec.columns.forEach((c) => {
    const i = header.indexOf(c.label.toLowerCase());
    if (i !== -1) indexOf.set(c.key, i);
  });

  const rows = [];
  for (let r = 1; r < grid.length; r += 1) {
    const line = grid[r] ?? [];
    const obj = {};
    let hasValue = false;
    for (const col of spec.columns) {
      const i = indexOf.get(col.key);
      const v = i === undefined ? '' : normaliseCell(line[i]);
      obj[col.key] = v;
      if (v) hasValue = true;
    }
    // Skip trailing blank lines rather than reporting them as invalid rows.
    if (hasValue) rows.push(obj);
  }

  return { rows, missingColumns, extraColumns, sheetName };
}
