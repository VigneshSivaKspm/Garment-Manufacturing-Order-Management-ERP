import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, ArrowRight, X } from 'lucide-react'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'

interface SearchResult {
  group: string
  ref: string
  title: string
  subtitle: string
  path: string
}

export function GlobalSearchModal() {
  const open = useAppStore((s) => s.searchOpen)
  const setOpen = useAppStore((s) => s.setSearchOpen)
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen(!open)
      }
      if (e.key === 'Escape' && open) {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setOpen])

  useEffect(() => {
    if (!open) return
    const q = query.trim().toLowerCase()
    let active = true
    async function run() {
      const out: SearchResult[] = []
      const [buyers, styles, orders, bundles, cartons, shipments, invoices, suppliers, rolls, lines] =
        await Promise.all([
          db.buyers.limit(100).toArray(),
          db.styles.limit(100).toArray(),
          db.salesOrders.limit(100).toArray(),
          db.garmentBundles.limit(100).toArray(),
          db.cartons.limit(100).toArray(),
          db.shipments.limit(100).toArray(),
          db.invoices.limit(100).toArray(),
          db.suppliers.limit(100).toArray(),
          db.fabricRolls.limit(100).toArray(),
          db.sewingLines.limit(50).toArray(),
        ])

      const match = (...fields: (string | undefined)[]) =>
        !q || fields.some((f) => (f ?? '').toLowerCase().includes(q))

      buyers.filter((b) => match(b.refNumber, b.name, b.city)).slice(0, 4).forEach((b) =>
        out.push({ group: 'Buyers', ref: b.refNumber, title: b.name, subtitle: `${b.category} · ${b.city}`, path: '/buyers' }),
      )
      styles.filter((s) => match(s.refNumber, s.styleName, s.category)).slice(0, 4).forEach((s) =>
        out.push({ group: 'Styles', ref: s.refNumber, title: s.styleName, subtitle: `${s.category} · ${s.gsm} GSM`, path: `/styles/${s.id}` }),
      )
      orders.filter((o) => match(o.refNumber, o.buyerPoRef, o.status)).slice(0, 5).forEach((o) =>
        out.push({ group: 'Buyer Orders', ref: o.refNumber, title: o.buyerPoRef, subtitle: `${o.totalOrderedQty.toLocaleString('en-IN')} pcs · ${o.status}`, path: `/orders/${o.id}` }),
      )
      bundles.filter((b) => match(b.refNumber, b.colour, b.size, b.shadeLot)).slice(0, 4).forEach((b) =>
        out.push({ group: 'Bundles', ref: b.refNumber, title: `${b.colour} / ${b.size}`, subtitle: `${b.quantity} pcs · ${b.status}`, path: '/cutting/bundles' }),
      )
      rolls.filter((r) => match(r.refNumber, r.colour, r.shadeLot)).slice(0, 3).forEach((r) =>
        out.push({ group: 'Fabric Rolls', ref: r.refNumber, title: `${r.colour} (${r.shadeLot})`, subtitle: `${r.measuredLengthM} m · ${r.qualityStatus}`, path: '/inventory/fabric-rolls' }),
      )
      lines.filter((l) => match(l.refNumber, l.name, l.supervisor)).slice(0, 3).forEach((l) =>
        out.push({ group: 'Sewing Lines', ref: l.refNumber, title: l.name, subtitle: `${l.efficiencyPct}% eff · ${l.status}`, path: '/sewing/lines' }),
      )
      cartons.filter((c) => match(c.refNumber, c.status)).slice(0, 3).forEach((c) =>
        out.push({ group: 'Cartons', ref: c.refNumber, title: `${c.totalPieces} pcs (${c.packingType})`, subtitle: c.status, path: '/packing/cartons' }),
      )
      shipments.filter((s) => match(s.refNumber, s.destination, s.status)).slice(0, 3).forEach((s) =>
        out.push({ group: 'Shipments', ref: s.refNumber, title: s.destination, subtitle: `${s.totalPieces} pcs · ${s.status}`, path: '/shipments' }),
      )
      invoices.filter((i) => match(i.refNumber, i.status)).slice(0, 3).forEach((i) =>
        out.push({ group: 'Invoices', ref: i.refNumber, title: `₹${(i.totalPaise / 100).toLocaleString('en-IN')}`, subtitle: i.status, path: '/finance/invoices' }),
      )
      suppliers.filter((s) => match(s.refNumber, s.name, s.city)).slice(0, 3).forEach((s) =>
        out.push({ group: 'Suppliers', ref: s.refNumber, title: s.name, subtitle: s.city, path: '/procurement/suppliers' }),
      )

      if (active) setResults(out)
    }
    void run()
    return () => {
      active = false
    }
  }, [query, open])

  if (!open) return null

  const grouped = results.reduce<Record<string, SearchResult[]>>((acc, item) => {
    acc[item.group] = acc[item.group] ?? []
    acc[item.group].push(item)
    return acc
  }, {})

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-start justify-center pt-[10vh] p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false)
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Global ERP Search"
    >
      <div className="w-full max-w-2xl rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--color-border)]">
          <Search className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search buyers, styles, orders, bundles, rolls, cartons, shipments, invoices…"
            className="flex-1 bg-transparent text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="h-7 w-7 rounded flex items-center justify-center text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)] cursor-pointer"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {Object.keys(grouped).length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--color-text-muted)]">
              No matching records found for “{query}”.
            </div>
          ) : (
            Object.entries(grouped).map(([group, items]) => (
              <div key={group} className="mb-2">
                <div className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  {group}
                </div>
                {items.map((item) => (
                  <button
                    key={`${item.group}-${item.ref}`}
                    type="button"
                    onClick={() => {
                      navigate(item.path)
                      setOpen(false)
                    }}
                    className="w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-[6px] hover:bg-[var(--color-surface-secondary)] text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono-ref text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[var(--color-primary)]/10 text-[var(--color-primary)] shrink-0">
                        {item.ref}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[var(--color-text)] truncate">{item.title}</div>
                        <div className="text-[11px] text-[var(--color-text-muted)] truncate">{item.subtitle}</div>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-[var(--color-text-muted)] shrink-0" />
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
        <div className="px-4 py-2 border-t border-[var(--color-border)] bg-[var(--color-bg)] text-[11px] text-[var(--color-text-muted)] flex items-center justify-between">
          <span>Shortcut: Ctrl + K / Cmd + K</span>
          <span>Press Esc to close</span>
        </div>
      </div>
    </div>
  )
}
