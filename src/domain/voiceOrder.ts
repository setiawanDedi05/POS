import {quantity} from './money';
import type {Product} from './types';
import {RETAIL_UNITS} from './units';

export type VoiceMatch = {product: Product; score: number};
export type VoiceParsedItem = {
  raw: string;
  query: string;
  qty: number;
  unit: string | null;
  matches: VoiceMatch[];
};

const UNIT_ALIASES: Record<string, string> = {
  bungkus: 'bungkus', bks: 'bungkus',
  botol: 'botol', btl: 'botol',
  pcs: 'pcs', pc: 'pcs', biji: 'pcs', buah: 'pcs',
  pack: 'pack', pak: 'pack',
  dus: 'dus', kardus: 'dus', dos: 'dus',
  kaleng: 'kaleng', klg: 'kaleng',
  sachet: 'sachet', saset: 'sachet', sct: 'sachet',
  pouch: 'pouch',
  kotak: 'kotak', box: 'kotak', boks: 'kotak',
  lusin: 'lusin', lsn: 'lusin',
  slop: 'slop', selop: 'slop',
  batang: 'batang', btg: 'batang',
  renteng: 'renteng', rtg: 'renteng',
  kg: 'kg', kilo: 'kg', kilogram: 'kg',
  gram: 'gram', gr: 'gram', g: 'gram',
  liter: 'liter', ltr: 'liter', l: 'liter',
  ml: 'ml', mililiter: 'ml',
  pasang: 'pasang', psg: 'pasang',
  lembar: 'lembar', lbr: 'lembar',
  roll: 'roll', rol: 'roll', gulung: 'roll',
  ikat: 'ikat', ikt: 'ikat',
};

const ONES: Record<string, number> = {
  satu: 1, dua: 2, tiga: 3, empat: 4, lima: 5,
  enam: 6, tujuh: 7, delapan: 8, sembilan: 9,
};

function clean(text: string): string {
  return text.trim().toLocaleLowerCase('id-ID').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}

export function phoneticKey(text: string): string {
  return clean(text)
    .replace(/oe/g, 'u')
    .replace(/dj/g, 'j')
    .replace(/tj/g, 'c')
    .replace(/sj/g, 'sy')
    .replace(/ph/g, 'f')
    .replace(/ie/g, 'i')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/[vy]/g, m => (m === 'v' ? 'f' : 'i'))
    .replace(/q/g, 'k')
    .replace(/x/g, 'ks')
    .replace(/z/g, 's')
    .replace(/(.)\1+/g, '$1');
}

function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const top = prev[j];
      prev[j] = a[i - 1] === b[j - 1] ? diag : 1 + Math.min(diag, prev[j], prev[j - 1]);
      diag = top;
    }
  }
  return prev[b.length];
}

function tokenSimilarity(qt: string, pt: string): number {
  if (qt === pt) return 1;
  const qp = phoneticKey(qt), pp = phoneticKey(pt);
  if (qp === pp && qp.length > 0) return 0.97;
  if (qt.length >= 3 && (pt.startsWith(qt) || pp.startsWith(qp))) return 0.9;
  const maxLen = Math.max(qp.length, pp.length);
  if (maxLen < 3) return 0;
  const sim = 1 - editDistance(qp, pp) / maxLen;
  return sim >= 0.62 ? sim : 0;
}

export function matchVoiceProducts(products: Product[], query: string, unit: string | null = null): VoiceMatch[] {
  const qClean = clean(query);
  if (!qClean) return [];
  const qTokens = qClean.split(' ');
  const qPhonetic = phoneticKey(qClean);
  const scored: VoiceMatch[] = [];

  for (const product of products) {
    if (!product.active) continue;
    const pClean = clean(product.name);
    const pPhonetic = phoneticKey(product.name);
    let score: number;

    if (pClean === qClean || clean(product.code) === qClean || (product.barcode && clean(product.barcode) === qClean)) {
      score = 1;
    } else if (pPhonetic === qPhonetic && qPhonetic.length > 0) {
      score = 0.97;
    } else {
      const pTokens = pClean.split(' ');
      let total = 0;
      let matched = 0;
      for (const qt of qTokens) {
        let best = 0;
        for (const pt of pTokens) best = Math.max(best, tokenSimilarity(qt, pt));
        total += best;
        if (best > 0) matched++;
      }
      if (matched === 0) continue;
      const coverage = total / qTokens.length;
      const extraPenalty = Math.max(0, pTokens.length - qTokens.length) * 0.03;
      const unmatchedPenalty = ((qTokens.length - matched) / qTokens.length) * 0.25;
      score = Math.max(0, coverage - extraPenalty - unmatchedPenalty);
    }

    if (unit && product.unit.toLocaleLowerCase('id-ID') === unit.toLocaleLowerCase('id-ID')) {
      score = Math.min(1.06, score + 0.06);
    }
    if (score >= 0.55) scored.push({product, score});
  }

  return scored
    .sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name, 'id-ID') || a.product.id.localeCompare(b.product.id))
    .slice(0, 5);
}

function buildUnitMap(customUnits: string[]): Map<string, string> {
  const map = new Map<string, string>(Object.entries(UNIT_ALIASES));
  for (const u of [...RETAIL_UNITS, ...customUnits]) {
    const key = clean(u);
    if (key && !map.has(key)) map.set(key, u.trim());
  }
  return map;
}

function parseNumberSlice(tokens: string[]): number | null {
  if (!tokens.length) return null;
  if (tokens.length === 1 && /^\d+$/.test(tokens[0])) {
    const n = Number(tokens[0]);
    return n >= 1 && n <= 10_000 ? quantity(n) : null;
  }
  let total = 0, current = 0, used = false;
  for (const word of tokens) {
    if (word in ONES) {
      current += ONES[word];
      used = true;
    } else if (word === 'sepuluh') {
      current += 10; used = true;
    } else if (word === 'sebelas') {
      current += 11; used = true;
    } else if (word === 'belas') {
      if (current < 2 || current > 9) return null;
      current += 10; used = true;
    } else if (word === 'puluh') {
      if (current < 1 || current > 9) return null;
      current *= 10; used = true;
    } else if (word === 'seratus') {
      current += 100; used = true;
    } else if (word === 'ratus') {
      if (current < 1 || current > 9) return null;
      current *= 100; used = true;
    } else {
      return null;
    }
  }
  total += current;
  return used && total >= 1 && total <= 10_000 ? quantity(total) : null;
}

function extractLeadingOrTrailingNumber(tokens: string[], fromEnd: boolean): {qty: number; rest: string[]} | null {
  const maxWidth = Math.min(4, tokens.length - 1);
  for (let width = maxWidth; width >= 1; width--) {
    const slice = fromEnd ? tokens.slice(tokens.length - width) : tokens.slice(0, width);
    const qty = parseNumberSlice(slice);
    if (qty !== null) {
      return {qty, rest: fromEnd ? tokens.slice(0, tokens.length - width) : tokens.slice(width)};
    }
  }
  return null;
}

function parseItemClause(raw: string, products: Product[], unitMap: Map<string, string>): VoiceParsedItem | null {
  const normalized = clean(raw);
  if (!normalized) return null;

  // Preserve product names ending with numbers (e.g., "Djarum 76", "Sampoerna Mild 16") when spoken without qty.
  const fullMatches = matchVoiceProducts(products, normalized);
  if (fullMatches[0]?.score >= 0.92) {
    return {raw: raw.trim(), query: normalized, qty: 1, unit: null, matches: fullMatches};
  }

  // Expand attached count+unit tokens like "2bungkus" or "2x" / "x2"
  const tokens = normalized
    .replace(/\b(\d+)([a-z]+)\b/g, (_, n, w) => (w === 'x' ? n : `${n} ${w}`))
    .replace(/\bx(\d+)\b/g, '$1')
    .split(' ')
    .filter(Boolean);

  let qty = 1;
  let unit: string | null = null;
  let queryTokens = tokens;

  const trySeUnit = (token: string): string | null => {
    if (!token.startsWith('se') || token.length < 4) return null;
    return unitMap.get(token.slice(2)) ?? null;
  };

  if (tokens.length >= 2) {
    const leadSeUnit = trySeUnit(tokens[0]);
    const leadNum = leadSeUnit ? null : extractLeadingOrTrailingNumber(tokens, false);
    const leadUnit = leadNum && leadNum.rest.length >= 2 ? unitMap.get(leadNum.rest[0]) : undefined;
    const lastUnit = unitMap.get(tokens[tokens.length - 1]);
    const tailNum = lastUnit ? extractLeadingOrTrailingNumber(tokens.slice(0, -1), true) : null;
    const tailNumberInFullMatch = tailNum && fullMatches.some(m => clean(m.product.name).split(' ').includes(String(tailNum.qty)));

    if (leadSeUnit) {
      qty = 1; unit = leadSeUnit; queryTokens = tokens.slice(1);
    } else if (leadNum && leadUnit) {
      qty = leadNum.qty; unit = leadUnit; queryTokens = leadNum.rest.slice(1);
    } else if (lastUnit && tailNum && tailNum.rest.length > 0 && !tailNumberInFullMatch) {
      qty = tailNum.qty; unit = lastUnit; queryTokens = tailNum.rest;
    } else {
      const bareTail = extractLeadingOrTrailingNumber(tokens, true);
      const bareTailInFullMatch = bareTail && fullMatches.some(m => clean(m.product.name).split(' ').includes(String(bareTail.qty)));
      if (bareTail && bareTail.rest.length > 0 && !bareTailInFullMatch) {
        qty = bareTail.qty; queryTokens = bareTail.rest;
      } else if (leadNum && leadNum.rest.length > 0) {
        qty = leadNum.qty; queryTokens = leadNum.rest;
      }
    }
  }

  const query = queryTokens.join(' ').trim() || normalized;
  const matches = matchVoiceProducts(products, query, unit);
  return {raw: raw.trim(), query, qty, unit, matches};
}

function tokenizeForSplit(raw: string): string[] {
  return clean(raw)
    .replace(/\b(\d+)([a-z]+)\b/g, (_, n, w) => (w === 'x' ? n : `${n} ${w}`))
    .replace(/\bx(\d+)\b/g, '$1')
    .split(' ')
    .filter(Boolean);
}

function matchNumberAt(tokens: string[], start: number): {qty: number; len: number} | null {
  const maxWidth = Math.min(4, tokens.length - start);
  for (let width = maxWidth; width >= 1; width--) {
    const qty = parseNumberSlice(tokens.slice(start, start + width));
    if (qty !== null) return {qty, len: width};
  }
  return null;
}

function isLeadingQtyChunk(tokens: string[], unitMap: Map<string, string>): boolean {
  if (tokens.length < 2) return false;
  if (tokens[0].startsWith('se') && tokens[0].length >= 4 && unitMap.has(tokens[0].slice(2))) return true;
  const num = matchNumberAt(tokens, 0);
  if (!num || num.len >= tokens.length) return false;
  if (unitMap.has(tokens[num.len])) return true;
  const last = tokens[tokens.length - 1];
  const lastIsNum = /^\d+$/.test(last) || parseNumberSlice([last]) !== null;
  if (!lastIsNum && !unitMap.has(last)) {
    for (let i = num.len + 1; i < tokens.length - 1; i++) {
      if (matchNumberAt(tokens, i)) return true;
    }
  }
  return false;
}

function splitContinuousTokens(tokens: string[], unitMap: Map<string, string>): string[] {
  if (tokens.length < 3) return [tokens.join(' ')];
  const isSeUnit = (t: string) => t.startsWith('se') && t.length >= 4 && unitMap.has(t.slice(2));
  const leadingMode = isLeadingQtyChunk(tokens, unitMap);
  const out: string[] = [];
  let start = 0;
  let i = 0;
  let hasProductWords = false;

  while (i < tokens.length) {
    if (leadingMode) {
      if (isSeUnit(tokens[i])) {
        if (hasProductWords && i > start) {
          out.push(tokens.slice(start, i).join(' '));
          start = i;
          hasProductWords = false;
        }
        i++;
        continue;
      }
      const num = matchNumberAt(tokens, i);
      if (num) {
        const hasUnit = i + num.len < tokens.length && unitMap.has(tokens[i + num.len]);
        const end = i + num.len + (hasUnit ? 1 : 0);
        const nextStartsQty = end < tokens.length && (isSeUnit(tokens[end]) || matchNumberAt(tokens, end) !== null);
        if (hasProductWords && i > start && end < tokens.length && !nextStartsQty) {
          out.push(tokens.slice(start, i).join(' '));
          start = i;
          hasProductWords = false;
        }
        i = end;
        continue;
      }
      hasProductWords = true;
      i++;
      continue;
    }

    // Trailing-qty mode: split right after [qty] [unit?] when followed by another item.
    const num = matchNumberAt(tokens, i);
    if (num && hasProductWords) {
      const hasUnit = i + num.len < tokens.length && unitMap.has(tokens[i + num.len]);
      const end = i + num.len + (hasUnit ? 1 : 0);
      if (end < tokens.length) {
        const nextStartsQty = isSeUnit(tokens[end]) || matchNumberAt(tokens, end) !== null;
        if (!nextStartsQty) {
          out.push(tokens.slice(start, end).join(' '));
          start = end;
          hasProductWords = false;
          i = end;
          continue;
        }
      }
      i = end;
      continue;
    }
    if (!isSeUnit(tokens[i])) hasProductWords = true;
    i++;
  }

  if (start < tokens.length) out.push(tokens.slice(start).join(' '));
  return out.filter(Boolean);
}

function splitClauses(text: string, products: Product[], unitMap: Map<string, string>): string[] {
  const rough = text.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
  const clauses: string[] = [];
  for (const part of rough) {
    const direct = matchVoiceProducts(products, part);
    if (direct[0]?.score >= 0.92) {
      clauses.push(part);
      continue;
    }
    const byWord = part.split(/\s+(?:dan|sama|lalu|terus|plus)\s+/i).map(s => s.trim()).filter(Boolean);
    for (const chunk of byWord.length ? byWord : [part]) {
      const chunkDirect = matchVoiceProducts(products, chunk);
      if (chunkDirect[0]?.score >= 0.92) {
        clauses.push(chunk);
        continue;
      }
      const tokens = tokenizeForSplit(chunk);
      clauses.push(...(tokens.length ? splitContinuousTokens(tokens, unitMap) : []));
    }
  }
  return clauses;
}

export function parseVoiceOrder(transcript: string, products: Product[], customUnits: string[] = []): VoiceParsedItem[] {
  const unitMap = buildUnitMap(customUnits);
  return splitClauses(transcript, products, unitMap)
    .map(clause => parseItemClause(clause, products, unitMap))
    .filter((item): item is VoiceParsedItem => item !== null);
}

export function bestVoiceOrder(candidates: string[], products: Product[], customUnits: string[] = []): {transcript: string; items: VoiceParsedItem[]} {
  const valid = candidates.map(c => c.trim()).filter(Boolean);
  if (!valid.length) return {transcript: '', items: []};
  let best = {transcript: valid[0], items: parseVoiceOrder(valid[0], products, customUnits), totalScore: -1};
  for (const candidate of valid) {
    const items = parseVoiceOrder(candidate, products, customUnits);
    const totalScore = items.reduce((sum, item) => sum + (item.matches[0]?.score ?? 0), 0);
    if (totalScore > best.totalScore) best = {transcript: candidate, items, totalScore};
  }
  return {transcript: best.transcript, items: best.items};
}
