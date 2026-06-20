/* eslint-disable prettier/prettier */

export type Item = {
  id: number
  name: string
  category: string
  code: string
  quantity: number
  price: number
  cost: number
}

export type UserSettings = {
  id: number | null
  currency_type: Currency
  exchange_rate: number
  rows_per_page: number
  password: string | null
}

export type UserSettingsValues = {
  exchange: string
  currency: string
  rows: number
  password: string
}

export type SettingsRow = {
  setting: string
  value: unknown
  type: string
}

export type Receipt = {
  id: number
  name: string
  total_price: number
  total_cost: number
  sold_at: Date
}

export type Content = {
  id: number
  receipt_id: number
  content_code: string
  content_quantity: number
}

export type ContentItem = Item & {
  total_price: number
  total_cost: number
}

export enum Currency {
  USD = "USD",
  LBP = "LBP"
}