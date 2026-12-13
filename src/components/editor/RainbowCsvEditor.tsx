import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Code2,
  Plus,
  Search,
  Table2,
} from 'lucide-react';
import { useIdeStore } from '../../store/useIdeStore';

const RAINBOW_FORGE_COLORS = [
  '#FF542E',
  '#F59E0B',
  '#10B981',
  '#E11D48',
  '#14B8A6',
  '#FB923C',
  '#84CC16',
  '#EAB308',
];

function parseDelimited(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function serializeDelimited(rows: string[][], delimiter: string): string {
  return (
    rows
      .map((r) =>
        r
          .map((val) => {
            if (
              val.includes(delimiter) ||
              val.includes('"') ||
              val.includes('\n')
            ) {
              return `"${val.replace(/"/g, '""')}"`;
            }
            return val;
          })
          .join(delimiter)
      )
      .join('\n') + '\n'
  );
}

export function RainbowCsvEditor({
  filePath,
  content,
  onSwitchToRaw,
}: {
  filePath: string;
  content: string;
  onSwitchToRaw: () => void;
}) {
  const ideTheme = useIdeStore((s) => s.ideTheme);
  const updateFileContentLocal = useIdeStore((s) => s.updateFileContentLocal);

  const [filterQuery, setFilterQuery] = useState('');
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortAsc, setSortAsc] = useState(true);

  const isDark = ideTheme === 'dark';
  const delimiter = filePath.toLowerCase().endsWith('.tsv') ? '\t' : ',';

  const rows = useMemo(
    () => parseDelimited(content, delimiter),
    [content, delimiter]
  );

  const headers = rows[0] || [];
  const dataRows = rows.slice(1).map((r, idx) => ({ idx: idx + 1, cells: r }));

  const filteredRows = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    let list = q
      ? dataRows.filter((r) => r.cells.some((c) => c.toLowerCase().includes(q)))
      : dataRows;

    if (sortCol !== null) {
      list = [...list].sort((a, b) => {
        const av = (a.cells[sortCol] || '').trim();
        const bv = (b.cells[sortCol] || '').trim();
        const na = Number(av);
        const nb = Number(bv);
        const cmp =
          av !== '' && bv !== '' && !Number.isNaN(na) && !Number.isNaN(nb)
            ? na - nb
            : av.localeCompare(bv);
        return sortAsc ? cmp : -cmp;
      });
    }
    return list;
  }, [dataRows, filterQuery, sortCol, sortAsc]);

  const handleCellEdit = (rowIdx: number, colIdx: number, nextVal: string) => {
    const nextRows = rows.map((r, rI) => {
      if (rI !== rowIdx) return r;
      const copy = [...r];
      while (copy.length <= colIdx) copy.push('');
      copy[colIdx] = nextVal;
      return copy;
    });
    updateFileContentLocal(filePath, serializeDelimited(nextRows, delimiter));
  };

  const handleAddRow = () => {
    const emptyRow = Array.from(
      { length: Math.max(1, headers.length) },
      () => ''
    );
    updateFileContentLocal(
      filePath,
      serializeDelimited([...rows, emptyRow], delimiter)
    );
  };

  const toggleSort = (cIdx: number) => {
    if (sortCol === cIdx) {
      setSortAsc(!sortAsc);
    } else {
      setSortCol(cIdx);
      setSortAsc(true);
    }
  };

  const borderCls = isDark ? 'border-[#262522]' : 'border-[#E6E4DD]';

  return (
    <div
      className={`flex h-full flex-col overflow-hidden text-xs ${
        isDark ? 'bg-[#111110] text-[#E7E5DF]' : 'bg-[#FAFAF7] text-[#141413]'
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 ${borderCls} ${
          isDark ? 'bg-[#161513]' : 'bg-[#F3F2EC]'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <Table2 className="h-4 w-4 text-[#FF542E]" />
          <span className="font-bold">Rainbow CSV</span>
          <span className="rounded bg-[#10B981]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#10B981]">
            {dataRows.length} Satır · {headers.length} Sütun
          </span>
          <span className="rounded bg-[#F59E0B]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#F59E0B]">
            {delimiter === '\t' ? 'TAB' : 'CSV (,)'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-1.5 h-3.5 w-3.5 opacity-50" />
            <input
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Tabloda filtrele..."
              className={`rounded-lg border py-1 pl-8 pr-2.5 text-xs outline-none ${
                isDark
                  ? 'border-[#2E2D2A] bg-[#111110] text-white focus:border-[#FF542E]'
                  : 'border-[#D9D7CE] bg-white text-[#141413] focus:border-[#FF542E]'
              }`}
            />
          </div>
          <button
            onClick={handleAddRow}
            className="flex items-center gap-1 rounded-lg bg-[#FF542E] px-2.5 py-1 font-bold text-white hover:bg-[#FF6845]"
          >
            <Plus className="h-3.5 w-3.5" />
            Satır Ekle
          </button>
          <button
            onClick={onSwitchToRaw}
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold ${borderCls}`}
          >
            <Code2 className="h-3.5 w-3.5 text-[#F59E0B]" />
            Ham Metin
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full border-collapse text-left font-mono text-[11px]">
          <thead
            className={`sticky top-0 z-10 ${
              isDark ? 'bg-[#1A1917]' : 'bg-[#F3F2EC]'
            }`}
          >
            <tr>
              <th className={`w-10 border px-2 py-1.5 text-center opacity-50 ${borderCls}`}>
                #
              </th>
              {headers.map((h, cIdx) => {
                const color =
                  RAINBOW_FORGE_COLORS[cIdx % RAINBOW_FORGE_COLORS.length];
                return (
                  <th
                    key={cIdx}
                    onClick={() => toggleSort(cIdx)}
                    style={{ color }}
                    className={`cursor-pointer border px-2.5 py-1.5 font-extrabold ${borderCls}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="truncate">{h || `Col ${cIdx + 1}`}</span>
                      <ArrowUpDown className="h-3 w-3 shrink-0 opacity-60" />
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {filteredRows.slice(0, 500).map((rowObj) => (
              <tr
                key={rowObj.idx}
                className={isDark ? 'hover:bg-white/5' : 'hover:bg-black/5'}
              >
                <td className={`border px-2 py-1 text-center opacity-45 ${borderCls}`}>
                  {rowObj.idx}
                </td>
                {headers.map((_h, cIdx) => {
                  const color =
                    RAINBOW_FORGE_COLORS[cIdx % RAINBOW_FORGE_COLORS.length];
                  return (
                    <td key={cIdx} className={`border p-0 ${borderCls}`}>
                      <input
                        value={rowObj.cells[cIdx] ?? ''}
                        onChange={(e) =>
                          handleCellEdit(rowObj.idx, cIdx, e.target.value)
                        }
                        style={{ color }}
                        className="w-full bg-transparent px-2.5 py-1 outline-none focus:bg-black/15"
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
