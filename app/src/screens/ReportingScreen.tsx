import { useMemo, useState } from "react";
import { ExportButtons } from "../features/reporting/ExportButtons";
import { applyFilters, DEFAULT_FILTERS, ReportFilters } from "../features/reporting/ReportFilters";
import { ReportingTable } from "../features/reporting/ReportingTable";
import { ReportTotals } from "../features/reporting/ReportTotals";
import { findMismatches } from "../lib/reconcile";
import { SAMPLE_LINE_ITEMS } from "../mock/data";

export function ReportingScreen() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const rows = useMemo(() => applyFilters(SAMPLE_LINE_ITEMS, filters), [filters]);
  const bad = useMemo(() => new Set(findMismatches(rows).map((m) => m.parentId)), [rows]);
  return (
    <>
      <div className="page-head">
        <div><h1>4. Reporting</h1><p className="muted">Campaigns, with their ad sets and ads underneath. Totals reconcile: each level adds up to the one above.</p></div>
        <ExportButtons rows={rows} />
      </div>
      <p className="InfoBar-uic InfoBar-uic--plain"><strong>Sample data.</strong> No real ads are running.</p>
      <ReportTotals items={rows} />
      <ReportFilters value={filters} onChange={setFilters} />
      {rows.length === 0 ? <div className="empty"><p>No line items match those filters.</p></div> : <ReportingTable items={rows} mismatchedParents={bad} />}
    </>
  );
}
