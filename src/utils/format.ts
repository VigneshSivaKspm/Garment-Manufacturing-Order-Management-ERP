import { format, parseISO, isValid } from 'date-fns'

/**
 * Format integer paise as INR currency string (e.g. ₹1,23,456.00)
 */
export function formatINR(paise: number, options?: { showDecimals?: boolean }): string {
  const rupees = (paise || 0) / 100
  const showDecimals = options?.showDecimals ?? false
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(rupees)
}

export function formatCurrency(paise: number, currency = 'INR', showDecimals = false): string {
  const value = (paise || 0) / 100
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: showDecimals ? 2 : 0,
      maximumFractionDigits: showDecimals ? 2 : 0,
    }).format(value)
  } catch {
    return `${currency} ${value.toFixed(showDecimals ? 2 : 0)}`
  }
}

export function formatNumber(value: number, maxDecimals = 0): string {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(Number.isFinite(value) ? value : 0)
}

export function formatDate(value?: string | Date | null): string {
  if (!value) return '—'
  const date = typeof value === 'string' ? parseISO(value) : value
  if (!isValid(date)) return '—'
  return format(date, 'dd/MM/yyyy')
}

export function formatDateTime(value?: string | Date | null): string {
  if (!value) return '—'
  const date = typeof value === 'string' ? parseISO(value) : value
  if (!isValid(date)) return '—'
  return format(date, 'dd/MM/yyyy HH:mm')
}

export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0%'
  return `${value.toFixed(decimals)}%`
}

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd')
}

export function nowISO(): string {
  return new Date().toISOString()
}

export function addDaysISO(days: number, from?: Date): string {
  const d = from ? new Date(from) : new Date()
  d.setDate(d.getDate() + days)
  return format(d, 'yyyy-MM-dd')
}

export function rupeesToPaise(rupees: number): number {
  return Math.round((Number.isFinite(rupees) ? rupees : 0) * 100)
}

export function paiseToRupees(paise: number): number {
  return (Number.isFinite(paise) ? paise : 0) / 100
}
