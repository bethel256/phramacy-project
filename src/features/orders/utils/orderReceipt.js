import { getLocaleCode, translateLiteral } from "@/i18n";
import { printHtmlDocument } from "@/utils/printDocument";
import { getOrderStatusMetaForRecord, getStatusMeta } from "@/features/workflow/utils/workflowUi";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMoney(value) {
  const numericValue = Number(value || 0);
  return new Intl.NumberFormat(getLocaleCode(), {
    style: "currency",
    currency: "ETB",
    maximumFractionDigits: 2,
  }).format(Number.isFinite(numericValue) ? numericValue : 0);
}

function formatDate(value) {
  if (!value) return translateLiteral("Not set");

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat(getLocaleCode(), {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function buildCustomerName(order) {
  const customer = order?.customer || {};
  return (
    customer.fullName ||
    [customer.first_name, customer.last_name].filter(Boolean).join(" ") ||
    customer.username ||
    customer.email ||
    translateLiteral("Customer")
  );
}

function buildReceiptNumber(order) {
  const fallbackId = String(order?._id || "")
    .slice(-8)
    .toUpperCase();

  return order?.paymentReference || `RCT-${fallbackId || "ORDER"}`;
}

function buildMetaRows(order) {
  const orderStatus = getOrderStatusMetaForRecord(order).label;
  const paymentStatus = getStatusMeta("payment", order?.paymentStatus).label;
  const deliveryStatus = getStatusMeta("delivery", order?.deliveryPreference).label;

  return [
    [translateLiteral("Receipt number"), buildReceiptNumber(order)],
    [
      translateLiteral("Transaction reference"),
      order?.paymentReference || translateLiteral("Pending transaction"),
    ],
    [translateLiteral("Customer"), buildCustomerName(order)],
    [
      translateLiteral("Pharmacy"),
      order?.pharmacy?.name || translateLiteral("Assigned pharmacy"),
    ],
    [translateLiteral("Status"), translateLiteral(orderStatus)],
    [translateLiteral("Payment"), translateLiteral(paymentStatus)],
    [translateLiteral("Fulfillment"), translateLiteral(deliveryStatus)],
    [translateLiteral("Created"), formatDate(order?.createdAt)],
    [translateLiteral("Paid at"), formatDate(order?.paidAt)],
    [translateLiteral("Verified at"), formatDate(order?.paymentVerifiedAt)],
    [
      translateLiteral("Payment provider"),
      order?.paymentProvider || order?.paymentMethod || translateLiteral("Not set"),
    ],
  ];
}

function buildItemsTable(order) {
  const items = Array.isArray(order?.items) ? order.items : [];

  if (!items.length) {
    return `
      <tr>
        <td colspan="4">${escapeHtml(translateLiteral("No rows available"))}</td>
      </tr>
    `;
  }

  return items
    .map((item) => {
      const medicineName =
        item?.medicine?.name ||
        item?.medicine?.generic_name ||
        translateLiteral("Medicine");
      const description =
        item?.medicine?.generic_name ||
        item?.medicine?.strength ||
        translateLiteral("No extra medicine detail");
      const quantity = Number(item?.quantity || 0);
      const unitPrice = Number(item?.unitPrice || 0);
      const lineTotal = Number(item?.lineTotal || unitPrice * quantity || 0);

      return `
        <tr>
          <td>
            <div class="item-name">${escapeHtml(medicineName)}</div>
            <div class="item-helper">${escapeHtml(description)}</div>
          </td>
          <td>${escapeHtml(String(quantity))}</td>
          <td>${escapeHtml(formatMoney(unitPrice))}</td>
          <td>${escapeHtml(formatMoney(lineTotal))}</td>
        </tr>
      `;
    })
    .join("");
}

function buildReceiptDocument(order) {
  const metaRows = buildMetaRows(order)
    .map(
      ([label, value]) => `
        <div class="meta-row">
          <span class="meta-label">${escapeHtml(label)}</span>
          <span class="meta-value">${escapeHtml(value)}</span>
        </div>
      `
    )
    .join("");

  const noteValue =
    order?.deliveryNote || order?.note || translateLiteral("No delivery note provided.");
  const customerAddress =
    order?.deliveryLocation?.address || translateLiteral("Not set");

  return `
    <!doctype html>
    <html lang="${escapeHtml(getLocaleCode().startsWith("am") ? "am" : "en")}">
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(`${translateLiteral("Receipt & transaction")} ${buildReceiptNumber(order)}`)}</title>
        <style>
          :root {
            color-scheme: light;
          }
          body {
            margin: 0;
            padding: 30px;
            font-family: Arial, sans-serif;
            color: #0f172a;
            background: #f8fafc;
          }
          .sheet {
            background: white;
            border: 1px solid #e2e8f0;
            border-radius: 24px;
            padding: 28px;
            box-shadow: 0 16px 40px rgba(15, 23, 42, 0.08);
          }
          .header {
            display: flex;
            justify-content: space-between;
            gap: 16px;
            align-items: flex-start;
          }
          .eyebrow {
            font-size: 12px;
            font-weight: 700;
            letter-spacing: 0.18em;
            text-transform: uppercase;
            color: #0f766e;
          }
          h1 {
            margin: 12px 0 6px;
            font-size: 30px;
          }
          .subtitle {
            margin: 0;
            color: #475569;
            line-height: 1.6;
          }
          .badge {
            display: inline-flex;
            align-items: center;
            border-radius: 999px;
            background: #ecfdf5;
            color: #047857;
            padding: 8px 12px;
            font-size: 12px;
            font-weight: 700;
          }
          .meta-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
            gap: 12px;
            margin: 24px 0;
          }
          .meta-row {
            border: 1px solid #e2e8f0;
            border-radius: 16px;
            padding: 14px 16px;
            background: #f8fafc;
          }
          .meta-label {
            display: block;
            font-size: 12px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.12em;
            color: #64748b;
          }
          .meta-value {
            display: block;
            margin-top: 8px;
            font-size: 15px;
            font-weight: 600;
            color: #0f172a;
            word-break: break-word;
          }
          .section-title {
            margin: 28px 0 12px;
            font-size: 16px;
            font-weight: 700;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            overflow: hidden;
            border-radius: 18px;
            border: 1px solid #e2e8f0;
          }
          th,
          td {
            padding: 12px 14px;
            border-bottom: 1px solid #e2e8f0;
            text-align: left;
            vertical-align: top;
            font-size: 13px;
          }
          th {
            background: #f1f5f9;
            color: #334155;
            text-transform: uppercase;
            letter-spacing: 0.12em;
            font-size: 11px;
          }
          tr:last-child td {
            border-bottom: 0;
          }
          .item-name {
            font-weight: 700;
            color: #0f172a;
          }
          .item-helper {
            margin-top: 4px;
            color: #64748b;
            font-size: 12px;
          }
          .totals {
            margin-top: 20px;
            display: flex;
            justify-content: flex-end;
          }
          .totals-card {
            min-width: 280px;
            border-radius: 18px;
            background: #0f172a;
            color: white;
            padding: 18px 20px;
          }
          .totals-label {
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 0.14em;
            color: rgba(255, 255, 255, 0.7);
          }
          .totals-value {
            margin-top: 10px;
            font-size: 26px;
            font-weight: 700;
          }
          .notes {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
            gap: 14px;
            margin-top: 24px;
          }
          .note-card {
            border: 1px solid #e2e8f0;
            border-radius: 18px;
            padding: 16px;
            background: #fff;
          }
          .footer {
            margin-top: 28px;
            color: #64748b;
            font-size: 12px;
          }
          @media print {
            body {
              padding: 0;
              background: white;
            }
            .sheet {
              box-shadow: none;
              border: 0;
              border-radius: 0;
            }
          }
        </style>
      </head>
      <body>
        <div class="sheet">
          <div class="header">
            <div>
              <div class="eyebrow">${escapeHtml(translateLiteral("Receipt & transaction"))}</div>
              <h1>${escapeHtml(buildReceiptNumber(order))}</h1>
              <p class="subtitle">${escapeHtml(translateLiteral("Order total"))}: ${escapeHtml(formatMoney(order?.totalAmount || 0))}</p>
            </div>
            <div class="badge">${escapeHtml(translateLiteral(getStatusMeta("payment", order?.paymentStatus).label))}</div>
          </div>

          <div class="meta-grid">${metaRows}</div>

          <div class="section-title">${escapeHtml(translateLiteral("Order Items"))}</div>
          <table>
            <thead>
              <tr>
                <th>${escapeHtml(translateLiteral("Medicine"))}</th>
                <th>${escapeHtml(translateLiteral("Quantity"))}</th>
                <th>${escapeHtml(translateLiteral("Unit cost (ETB)"))}</th>
                <th>${escapeHtml(translateLiteral("Total (ETB)"))}</th>
              </tr>
            </thead>
            <tbody>${buildItemsTable(order)}</tbody>
          </table>

          <div class="totals">
            <div class="totals-card">
              <div class="totals-label">${escapeHtml(translateLiteral("Order total"))}</div>
              <div class="totals-value">${escapeHtml(formatMoney(order?.totalAmount || 0))}</div>
            </div>
          </div>

          <div class="notes">
            <div class="note-card">
              <div class="meta-label">${escapeHtml(translateLiteral("Delivery address"))}</div>
              <div class="meta-value">${escapeHtml(customerAddress)}</div>
            </div>
            <div class="note-card">
              <div class="meta-label">${escapeHtml(translateLiteral("Delivery note"))}</div>
              <div class="meta-value">${escapeHtml(noteValue)}</div>
            </div>
          </div>

          <div class="footer">
            ${escapeHtml(translateLiteral("Generated"))}: ${escapeHtml(formatDate(new Date().toISOString()))}
          </div>
        </div>
      </body>
    </html>
  `;
}

export function printOrderReceipt(order) {
  if (!order) {
    throw new Error(translateLiteral("Failed to open receipt"));
  }

  return printHtmlDocument({
    title: `${translateLiteral("Receipt & transaction")} ${buildReceiptNumber(order)}`,
    html: buildReceiptDocument(order),
  });
}

export function getOrderReceiptNumber(order) {
  return buildReceiptNumber(order);
}
