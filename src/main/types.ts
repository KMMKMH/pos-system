/* eslint-disable prettier/prettier */

export type PrintedInvoiceItem = {
  name: string
  category: string
  code: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

export type PrintedInvoiceData = {
  invoiceNumber: string
  date: string
  currency: string
  rate: number
  items: PrintedInvoiceItem[]
  total: number
}

export type PrintedReceiptItem = {
  name: string
  quantity: number
  unitPrice: number
  lineTotal: number
}

export type PrintedReceiptData = {
  items: PrintedReceiptItem[]
  total: number
  currency: string
  rate: number
  orderNumber: string
}