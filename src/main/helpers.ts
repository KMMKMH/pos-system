/* eslint-disable prettier/prettier */
import { app, BrowserWindow } from "electron"
import { PrintedInvoiceData } from "./types"
import { PosPrintData, PosPrinter } from "electron-pos-printer"
import { PrintedReceiptData } from "./types"
import path from "path"
import fs from "fs"

const formatMoney = (value): string => {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

const escapeHtml = (text): string => {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;")
}

const generateInvoiceHTML = (data: PrintedInvoiceData): string => {
  const rows = data.items
    .map((item, index) => {
      return `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(item.name)}</td>
          <td>${escapeHtml(item.category)}</td>
          <td>${escapeHtml(item.code)}</td>
          <td>${item.quantity}</td>
          <td>${formatMoney(data.currency === "USD" ? item.unitPrice : (item.unitPrice * data.rate))}</td>
          <td>${formatMoney(data.currency === "USD" ? item.lineTotal : (item.lineTotal * data.rate))}</td>
        </tr>
      `
    })
    .join("")

  const totalUSD = data.total
  const totalLBP = data.total * data.rate
  const logoFilePath = app.isPackaged ? path.join(process.resourcesPath, "resources", "POS.png") : path.join(__dirname, "../../resources/POS.png")
  const logoBase64 = fs.readFileSync(logoFilePath, "base64")
  const logoSrc = `data:image/png;base64,${logoBase64}`

  return `
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <title>Invoice ${escapeHtml(data.invoiceNumber)}</title>
        <style>
          @page {
            size: A4;
            margin: 15mm;
          }

          * {
            box-sizing: border-box;
          }

          body {
            font-family: Arial, sans-serif;
            color: #000;
            font-size: 13px;
            margin: 0;
            padding: 0;
          }

          .container {
            width: 100%;
          }

          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 30px;
          }

          .logo {
            width: 50px;
            object-fit: contain;
          }

          .logo-section {
            display: flex;
            gap: 20px;
            align-items: flex-start;
          }

          .title {
            font-size: 28px;
            font-weight: bold;
            margin-bottom: 10px;
          }

          .section {
            margin-bottom: 20px;
          }

          .section-title {
            font-size: 15px;
            font-weight: bold;
            margin-bottom: 8px;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
          }

          th, td {
            border: 1px solid #ccc;
            padding: 8px;
            text-align: center;
          }

          th {
            background: #f2f2f2;
          }

          .totals {
            width: 320px;
            margin-left: auto;
            margin-top: 25px;
          }

          .totals-row {
            display: flex;
            justify-content: space-between;
            padding: 6px 0;
          }

          .grand-total {
            border-top: 2px solid #000;
            margin-top: 8px;
            padding-top: 8px;
            font-weight: bold;
            font-size: 16px;
          }

          .footer {
            margin-top: 40px;
            font-size: 12px;
            color: #444;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="logo-section">
              <div><img class="logo" src="${logoSrc}" /></div>
              <div>
                <div class="title">INVOICE</div>
                <div><strong>Invoice #:</strong> ${escapeHtml(data.invoiceNumber)}</div>
                <div><strong>Date:</strong> ${escapeHtml(data.date)}</div>
              </div>
            </div>

            <div>
              <div><strong>POS System</strong></div>
              <div>Lebanon</div>
            </div>
          </div>

          <div class="section">
            <div class="section-title">Items</div>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Code</th>
                  <th>Qty</th>
                  <th>Unit Price (${data.currency === "USD" ? "USD" : "LBP"})</th>
                  <th>Total (${data.currency === "USD" ? "USD" : "LBP"})</th>
                </tr>
              </thead>
              <tbody>
                ${rows}
              </tbody>
            </table>
          </div>

          <div class="totals">
            <div class="totals-row">
              <span>Total (USD)</span>
              <span>${formatMoney(totalUSD)} USD</span>
            </div>
            <div class="totals-row">
              <span>Total (LBP)</span>
              <span>${formatMoney(totalLBP)} LBP</span>
            </div>
            <div class="totals-row grand-total">
              <span>Selected Currency</span>
              <span>${formatMoney(data.currency === "USD" ? totalUSD : totalLBP)} ${escapeHtml(data.currency)}</span>
            </div>
          </div>

          <div class="footer">
            Thank you for your purchase.
          </div>
        </div>
      </body>
    </html>
  `
}

export const printInvoice = async (data: PrintedInvoiceData): Promise<void> => {
  const printWindow = new BrowserWindow({
    width: 1000,
    height: 1400,
    show: false,
  })

  const cleanup = (): void => {
    if (!printWindow.isDestroyed()) {
      printWindow.destroy()
    }
  }

  try {
    const html = generateInvoiceHTML(data)

    await printWindow.loadURL(
      `data:text/html;charset=utf-8,${encodeURIComponent(html)}`
    )

    await new Promise<void>((resolve, reject) => {
      printWindow.webContents.print(
        {
          silent: false,
          printBackground: true,
          landscape: false,
          pageSize: "A4",
        },
        (success, failureReason) => {
          cleanup()

          if (!success) {
            reject(new Error(failureReason || "Invoice print failed"))
            return
          }

          resolve()
        }
      )
    })
  } catch (error) {
    cleanup()
    throw error
  }
}

export const printReceipt = async (data: PrintedReceiptData): Promise<void> => {
  const dateTime = new Date()
  const receiptData: PosPrintData[] = [
    {
      type: "text",
      value: "POS System",
      style: {
        textAlign: "center",
        fontWeight: "700",
        fontSize: "18px",
      },
    },
    {
      type: "text",
      value: "Lebanon",
      style: {
        textAlign: "center",
        fontSize: "12px",
      },
    },
    {
      type: "text",
      value: `Receipt-${data.orderNumber}`,
      style: {
        textAlign: "center",
        fontSize: "10px",
      },
    },
    {
      type: "text",
      value: dateTime.toLocaleString(),
      style: {
        textAlign: "center",
        fontSize: "10px",
      },
    },
    {
      type: "text",
      value: "------------------------------------------------------------------------------",
      style: {
        fontSize: "10px",
        textAlign: "center",
      },
    },
  ]

  data.items.forEach((item) => {
    receiptData.push(
      {
        type: "text",
        value: item.name,
        style: {
          fontSize: "12px",
          fontWeight: "700",
        },
      },
      {
        type: "text",
        value: `${item.quantity} x ${formatMoney(data.currency === "USD" ? item.unitPrice : (item.unitPrice * data.rate))}`,
        style: {
          fontSize: "12px",
          textAlign: "right",
        },
      },
      {
        type: "text",
        value: `= ${formatMoney(data.currency === "USD" ? item.lineTotal : (item.lineTotal * data.rate))} ${data.currency}`,
        style: {
          fontSize: "12px",
          textAlign: "right",
        },
      },
      {
        type: "text",
        value: "------------------------------------------------------------------------------",
        style: {
          fontSize: "10px",
          textAlign: "center",
        },
      }
    )
  })

  receiptData.push(
    {
      type: "text",
      value: `TOTAL: ${formatMoney(data.currency === "USD" ? data.total : (data.total * data.rate))} ${data.currency}`,
      style: {
        textAlign: "right",
        fontWeight: "700",
        fontSize: "16px",
      },
    },
    {
      type: "text",
      value: "Thank you for your purchase!",
      style: {
        textAlign: "center",
        fontSize: "12px",
      },
    }
  )

  await PosPrinter.print(receiptData, {
    preview: false,
    margin: "0 0 0 0",
    copies: 1,
    printerName: "Xprinter XP-365B",
    boolean: false,
    silent: false
  })
}