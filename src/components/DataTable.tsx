// A small table. Where it's too narrow for its columns (a phone, or very large text), each row
// becomes a little list instead, with every figure beside its column's name. The roles are written
// out because a table laid out as blocks stops being one to a screen reader.

import type { ReactNode } from 'react';
import './DataTable.css';

export function DataTable({
  name,
  heads,
  rows,
  wordy = false,
  wide = false,
}: {
  /** What it is, for a screen reader. */
  name: string;
  heads: string[];
  /** The first cell of each names the row. */
  rows: { key: string; cells: ReactNode[]; /** Stands out from the rest. */ mark?: boolean }[];
  /** Sentences in its cells, not figures: it needs more room before it's a table. */
  wordy?: boolean;
  /** Several columns with long names: it needs more room too. */
  wide?: boolean;
}) {
  return (
    <div className={`table${wordy ? ' table--wordy' : ''}${wide ? ' table--wide' : ''}`}>
      <table role="table" aria-label={name}>
        <thead role="rowgroup">
          <tr role="row">
            {heads.map((h, i) => (
              <th key={i} role="columnheader" scope="col">
                {h || <span className="sr-only">{name}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map(({ key, mark, cells: [first, ...rest] }) => (
            <tr key={key} role="row" className={mark ? 'table__mark' : undefined}>
              <th role="rowheader" scope="row">
                {first}
              </th>
              {rest.map((cell, i) => (
                <td key={i} role="cell">
                  <span className="table__head" aria-hidden="true">
                    {heads[i + 1]}
                  </span>
                  <span className="table__cell">{cell}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
