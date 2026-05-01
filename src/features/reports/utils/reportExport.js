import { getLocaleCode, translateLiteral } from "@/i18n";
import { printHtmlDocument } from "@/utils/printDocument";

function downloadBlob(filename, mimeType, content) {
  const blob = new Blob([content], { type: mimeType });
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.URL.revokeObjectURL(url);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escapeCsvValue(value) {
  const normalized = String(value ?? "");
  if (/[",\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

function formatFilterValue(value) {
  if (!value) return translateLiteral("Not set");
  try {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleString(getLocaleCode());
    }
  } catch {
    // noop
  }
  return translateLiteral(String(value));
}

function formatTableCellValue(value) {
  if (value == null || value === "") {
    return "";
  }

  if (value instanceof Date) {
    return value.toLocaleString(getLocaleCode());
  }

  if (typeof value === "string") {
    const parsedDate = new Date(value);
    if (!Number.isNaN(parsedDate.getTime()) && /[-:TZ]/.test(value)) {
      return parsedDate.toLocaleString(getLocaleCode());
    }
  }

  if (typeof value === "string") {
    return translateLiteral(value);
  }

  return String(value);
}

function buildReportTableHtml(report) {
  const headers = (report?.columns || [])
    .map((column) => `<th>${escapeHtml(translateLiteral(column.label))}</th>`)
    .join("");

  const rows = (report?.rows || [])
    .map((row) => {
      const cells = (report?.columns || [])
        .map((column) => `<td>${escapeHtml(formatTableCellValue(row?.[column.key]))}</td>`)
        .join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  return `
    <table>
      <thead>
        <tr>${headers}</tr>
      </thead>
      <tbody>
        ${rows || `<tr><td colspan="${Math.max(report?.columns?.length || 1, 1)}">${escapeHtml(translateLiteral("No rows available"))}</td></tr>`}
      </tbody>
    </table>
  `;
}

function buildReportDocument(report) {
  const summary = (report?.summary || [])
    .map(
      (item) => `
        <div class="summary-card">
          <div class="summary-label">${escapeHtml(translateLiteral(item.label))}</div>
          <div class="summary-value">${escapeHtml(item.value ?? "-")}</div>
          <div class="summary-helper">${escapeHtml(translateLiteral(item.helper ?? ""))}</div>
        </div>
      `
    )
    .join("");

  return `
    <!doctype html>
    <html lang="${getLocaleCode().startsWith("am") ? "am" : "en"}">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(translateLiteral(report?.title || "Report"))}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            margin: 32px;
            color: #0f172a;
          }
          h1 {
            margin: 0 0 8px;
            font-size: 26px;
          }
          p {
            margin: 0 0 8px;
            color: #475569;
          }
          .meta {
            margin: 18px 0 24px;
            font-size: 13px;
            color: #475569;
          }
          .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
            gap: 12px;
            margin: 24px 0;
          }
          .summary-card {
            border: 1px solid #cbd5e1;
            border-radius: 12px;
            padding: 14px;
            background: #f8fafc;
          }
          .summary-label {
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: #64748b;
          }
          .summary-value {
            margin-top: 8px;
            font-size: 24px;
            font-weight: 700;
            color: #0f172a;
          }
          .summary-helper {
            margin-top: 6px;
            font-size: 12px;
            color: #475569;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
          }
          th, td {
            border: 1px solid #cbd5e1;
            padding: 10px 12px;
            text-align: left;
            vertical-align: top;
            font-size: 13px;
          }
          th {
            background: #e2e8f0;
          }
          @media print {
            body {
              margin: 12mm;
            }
          }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(translateLiteral(report?.title || "Report"))}</h1>
        <p>${escapeHtml(translateLiteral(report?.subtitle || ""))}</p>
        <div class="meta">
          <div><strong>${escapeHtml(translateLiteral("Generated:"))}</strong> ${escapeHtml(formatFilterValue(report?.generatedAt))}</div>
          <div><strong>${escapeHtml(translateLiteral("Scope:"))}</strong> ${escapeHtml(translateLiteral(report?.filters?.scopeLabel || "Current access scope"))}</div>
          <div><strong>${escapeHtml(translateLiteral("Date From:"))}</strong> ${escapeHtml(formatFilterValue(report?.filters?.dateFrom))}</div>
          <div><strong>${escapeHtml(translateLiteral("Date To:"))}</strong> ${escapeHtml(formatFilterValue(report?.filters?.dateTo))}</div>
          <div><strong>${escapeHtml(translateLiteral("Status Filter:"))}</strong> ${escapeHtml(formatFilterValue(report?.filters?.status))}</div>
        </div>
        <div class="summary-grid">${summary}</div>
        ${buildReportTableHtml(report)}
      </body>
    </html>
  `;
}

export function exportReportAsCsv(report) {
  const rows = report?.rows || [];
  const columns = report?.columns || [];
  const headerLine = columns
    .map((column) => escapeCsvValue(translateLiteral(column.label)))
    .join(",");
  const bodyLines = rows.map((row) =>
    columns
      .map((column) => escapeCsvValue(formatTableCellValue(row?.[column.key] ?? "")))
      .join(",")
  );
  const content = [headerLine, ...bodyLines].join("\n");
  downloadBlob(`${report.exportBaseName || "report"}.csv`, "text/csv;charset=utf-8", content);
}

export function exportReportAsXls(report) {
  const html = buildReportDocument(report);
  downloadBlob(
    `${report.exportBaseName || "report"}.xls`,
    "application/vnd.ms-excel;charset=utf-8",
    html
  );
}

export function exportReportAsPdf(report) {
  return printHtmlDocument({
    title: translateLiteral(report?.title || "Report"),
    html: buildReportDocument(report),
  });
}
