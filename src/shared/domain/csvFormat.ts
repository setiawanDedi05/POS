function safeCell(value: unknown) {
  let s = String(value ?? '');
  if (/^(\s*[=+\-@\t\r]|')/.test(s)) {
    s = `'${s}`;
  }
  return `"${s.replaceAll('"', '""')}"`;
}
export function csv(rows: unknown[][]) {
  return '\uFEFF' + rows.map((row) => row.map(safeCell).join(',')).join('\r\n');
}
export function parseCsv(source: string, maxLength = 2_000_000, maxCellLength = 2000): string[][] {
  if (source.length > maxLength) {
    throw new Error(
      maxLength === 2_000_000 ? 'CSV maksimal 2 MB.' : 'CSV melebihi batas ukuran import.',
    );
  }
  const text = source.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  let closed = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
        closed = true;
      } else {
        cell += c;
      }
    } else if (c === '"') {
      if (cell || closed) {
        throw new Error('Tanda kutip CSV tidak valid.');
      }
      quoted = true;
    } else if (c === ',' || c === '\n' || c === '\r') {
      row.push(cell);
      cell = '';
      closed = false;
      if (c !== ',') {
        if (row.some((v) => v !== '')) {
          rows.push(row);
        }
        row = [];
        if (c === '\r' && text[i + 1] === '\n') {
          i++;
        }
      }
    } else {
      if (closed) {
        throw new Error('Karakter setelah penutup kutip CSV tidak valid.');
      }
      cell += c;
    }
    if (rows.length > 10_000 || cell.length > maxCellLength) {
      throw new Error('CSV terlalu besar.');
    }
  }
  if (quoted) {
    throw new Error('Kutip CSV belum ditutup.');
  }
  row.push(cell);
  if (row.some((v) => v !== '')) {
    rows.push(row);
  }
  return rows.map((r) => r.map((c) => (/^'(\s*[=+\-@\t\r]|')/.test(c) ? c.slice(1) : c)));
}
