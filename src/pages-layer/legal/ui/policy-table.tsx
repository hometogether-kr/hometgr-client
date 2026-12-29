import type { ReactNode } from "react";

import styles from "./legal.module.css";

interface PolicyTableProps {
  columns: string[];
  rows: ReactNode[][];
}

export function PolicyTable({ columns, rows }: PolicyTableProps) {
  return (
    <table className={styles.table} data-stacked={columns.length > 2 || undefined}>
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column} scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={index}>
            {row.map((value, i) => (
              <td key={columns[i]}>
                <span aria-hidden="true" className={styles.field}>
                  {columns[i]}
                </span>
                {value}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
