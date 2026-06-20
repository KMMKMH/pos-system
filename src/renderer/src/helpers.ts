/* eslint-disable prettier/prettier */


export const formatMoney = (value: number): string => {
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
}

export const isNumeric = (str: string): boolean => {
  if (typeof str != "string" || str.trim() === '') return false
  const num = Number(str)
  return !isNaN(num) && isFinite(num)
}
