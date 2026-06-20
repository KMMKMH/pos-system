/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/explicit-function-return-type */
/* eslint-disable prettier/prettier */
import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import argon2 from "argon2";
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/POS.png?asset'
import { PosPrinter } from 'electron-pos-printer'
import { db } from "../renderer/src/components/db";
import { printInvoice, printReceipt } from './helpers'

let isAuthenticated = false;

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    title: "POS System",
    width: 1500,
    height: 770,
    minWidth: 900,
    minHeight: 670,
    show: false,
    autoHideMenuBar: true,
    icon: icon,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      nodeIntegration: true,
      contextIsolation: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  ipcMain.handle("print-invoice", async (_event, invoiceData) => {
    try {
      await printInvoice(invoiceData)
    } catch (e) {
      console.error("MAIN PRINT IVOICE ERROR:", e)
      throw e
    }
  })

  ipcMain.handle("is-authenticated", async () => {
    try {
      return isAuthenticated
    } catch (e) {
      console.error("MAIN AUTHENTICATION ERROR:", e)
      return false
    }
  })

  ipcMain.handle("pos:print", async (_event, data, options) => {
    try {
      await PosPrinter.print(data, options)
    } catch (e) {
      console.error("MAIN PRINT STAMP ERROR:", e)
      throw e
    }
  })

  ipcMain.handle("pos:print-receipt", async (_event, receiptData) => {
    try {
      await printReceipt(receiptData)
    } catch (e) {
      console.error("MAIN PRINT RECEIPT ERROR:", e)
      throw e
    }
  })

  ipcMain.handle("db:check-password", async (_event, data) => {
    try {
      const res = await argon2.verify(data.hashedPassword, data.password);
      isAuthenticated = res
      return res
    } catch (e) {
      console.error("MAIN CHECK PASSWORD ERROR:", e)
      return false
    }
  })

  ipcMain.handle('db:add-item', async (_event, data) => {
    try {
      await db.query(
        "INSERT INTO items (name, category, code, quantity, price, cost) VALUES (?, ?, ?, ?, ?, ?)",
        [
          data.name,
          data.category,
          data.code,
          data.quantity,
          data.price,
          data.cost
        ]
      )
      return { success: true }

    } catch (e) {
      console.error("MAIN INSERT ERROR:", e)
      return { success: false, error: e }
    }
  })

  ipcMain.handle("db:get-items", async (_event, data) => {
    try {
      const searchText = data.search.trim().toLowerCase()
      const search = `%${searchText}%`

      const [rows] = await db.query(
        `SELECT *
        FROM items
        WHERE (
          ? = ''
          OR LOWER(name) LIKE ?
          OR LOWER(category) LIKE ?
          OR code LIKE ?
        )
        ORDER BY id DESC
        LIMIT ? OFFSET ?
        `, [searchText, search, search, search, data.limit, data.offset]
      )
      const [countRes] = await db.query(
        `SELECT COUNT(*) as total
        FROM items
        WHERE (
          ? = ''
          OR LOWER(name) LIKE ?
          OR LOWER(category) LIKE ?
          OR code LIKE ?
        )
        `, [searchText, search, search, search]
      )
      const count = countRes[0].total
      const res = {
        rows,
        count
      }
      return res
    } catch (e) {
      console.error("MAIN FETCH ERROR:", e)
      throw e
    }
  })

  ipcMain.handle("db:get-item", async (_event, code) => {
    try {
      const [rows] = await db.query("SELECT * FROM items WHERE code=?", [code])
      return rows
    } catch (e) {
      console.error("MAIN FETCH ITEM ERROR:", e)
      throw e
    }
  })

  ipcMain.handle('db:get-contents', async (_event, receipt_id) => {
    try {
      const [row] = await db.query("SELECT * FROM sold_items_contents WHERE receipt_id=?", [receipt_id])
      return row
    } catch (e) {
      console.error("MAIN CONTENTS ERROR:", e)
      throw e
    }
  })

  ipcMain.handle("db:get-history", async (_event, data) => {
    try {
      const searchText = data.search.trim().toLowerCase()
      const search = `%${searchText}%`

      const [rows] = await db.query(
        `SELECT *
        FROM sold_items
        WHERE (
          ? = ''
          OR LOWER(name) LIKE ?
          OR DATE_FORMAT(sold_at, '%d/%m/%Y %H:%i:%s') LIKE ?
        )
        ORDER BY sold_at DESC
        LIMIT ? OFFSET ?
        `, [searchText, search, search, data.limit, data.offset]
      )
      const [countRes] = await db.query(
        `SELECT COUNT(*) as total
        FROM sold_items
        WHERE (
          ? = ''
          OR LOWER(name) LIKE ?
          OR DATE_FORMAT(sold_at, '%d/%m/%Y %H:%i:%s') LIKE ?
        )
        `, [searchText, search, search]
      )
      const count = countRes[0].total
      const res = {
        rows,
        count
      }
      return res
    } catch (e) {
      console.error("MAIN HISTORY ERROR:", e)
      throw e
    }
  })

  ipcMain.handle("db:get-settings", async () => {
    try {
      const [row] = await db.query("SELECT * FROM user_settings")
      return row
    } catch (e) {
      console.error("MAIN SETTINGS ERROR:", e)
      throw e
    }
  })

  ipcMain.handle("db:update-settings", async (_event, data) => {
    try {
      const password = data.password ? await argon2.hash(data.password, {type: argon2.argon2id}) : null
      const query = `UPDATE user_settings SET currency_type=?, exchange_rate=?, rows_per_page=?${password ? ", password=?" : ""} WHERE id=?`
      await db.query(query, password ? [
        data.currency_type, 
        data.exchange_rate,
        data.rows_per_page,
        password,
        data.id
      ] : [
        data.currency_type, 
        data.exchange_rate,
        data.rows_per_page,
        data.id
      ])
      return { success: true }
    } catch (e) {
      console.error("MAIN SETTINGS ERROR:", e)
      return { success: false }
    }
  })

  ipcMain.handle("db:update-item", async (_event, data) => {
    try {
      await db.query("UPDATE items SET quantity=?, price=?, cost=? WHERE id=?", [data.quantity, data.price, data.cost, data.id])
      return { success: true }
    } catch (e) {
      console.error("MAIN UPDATE ERROR:", e)
      throw e
    }
  })

  ipcMain.handle("db:update-quantity", async (_event, data) => {
    try {
      await db.query("UPDATE items SET quantity=? WHERE id=?", [data.quantity, data.id])
      return { success: true }
    } catch (e) {
      console.error("MAIN UPDATE ERROR:", e)
      throw e
    }
  })

  ipcMain.handle("db:delete-item", async (_event, id) => {
    try {
      await db.query("DELETE from items WHERE id=?", [id])
      return { success: true }
    } catch (e) {
      console.error("MAIN DELETE ERROR:", e)
      throw e
    }
  })

  ipcMain.handle('db:add-order', async (_event, order) => {
    try {
      const [res] = await db.query(
        "INSERT INTO sold_items (name, total_price, total_cost) VALUES (?, ?, ?)",
        [
          order.name,
          order.total_price,
          order.total_cost
        ]
      )
      return { success: true, id: (res["insertId"] || null) }

    } catch (e) {
      console.error("MAIN INSERT ERROR:", e)
      return { success: false, error: e }
    }
  })

  ipcMain.handle('db:add-content', async (_event, content) => {
    try {
      await db.query(
        "INSERT INTO sold_items_contents (receipt_id, content_code, content_quantity) VALUES (?, ?, ?)",
        [
          content.id,
          content.code,
          content.quantity
        ]
      )
      return { success: true }

    } catch (e) {
      console.error("MAIN INSERT ERROR:", e)
      return { success: false, error: e }
    }
  })

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

const testDB = async () => {
  try {
    await db.query("SELECT 1");
    console.log("Database connected!");
  } catch (err) {
    console.error("Database connection failed...", err);
  }
}

testDB();

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
