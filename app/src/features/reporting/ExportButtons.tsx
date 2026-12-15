import { useState } from "react";
import type { LineItem } from "../../types";
import { lineItemsCsv } from "../../lib/csv";
import { downloadWorkbook } from "../../lib/workbook";

/** Download the current rows as CSV, or as an Excel file with separate Campaigns, Ad sets and Ads tabs. */
export function ExportButtons({ rows }: { rows: LineItem[] }) {
  const [busy, setBusy] = useState(false);
  const day = new Date().toISOString().slice(0, 10);

  const csv = () => {
    const url = URL.createObjectURL(new Blob([lineItemsCsv(rows)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `argus-line-items-${day}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const excel = async () => {
    setBusy(true);
    try { await downloadWorkbook(rows, `argus-line-items-${day}.xlsx`); } finally { setBusy(false); }
  };

  return (
    <div className="actions">
      <button type="button" className="Button-uic Button-uic--outlined" disabled={rows.length === 0} onClick={csv}>Download CSV</button>
      <button type="button" className="Button-uic" disabled={rows.length === 0 || busy} onClick={() => void excel()}>{busy ? "Preparing…" : "Download Excel (3 tabs)"}</button>
    </div>
  );
}
