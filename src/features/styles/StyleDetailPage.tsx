import { useParams, Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, Printer, FileText } from 'lucide-react'
import { db } from '@/database/db'
import { Card, PageHeader, StatusBadge, Swatch, Button, Badge, EmptyState } from '@/components/ui/primitives'
import { formatINR, formatNumber } from '@/utils/format'
import { exportToPDF } from '@/utils/exports'

export function StyleDetailPage() {
  const { id } = useParams()
  const style = useLiveQuery(() => (id ? db.styles.get(id) : undefined), [id])
  const buyer = useLiveQuery(() => (style ? db.buyers.get(style.buyerId) : undefined), [style?.buyerId])
  const techPack = useLiveQuery(
    () => (id ? db.technicalPacks.where('styleId').equals(id).first() : undefined),
    [id],
  )
  const bom = useLiveQuery(
    () => (id ? db.billsOfMaterials.where('styleId').equals(id).first() : undefined),
    [id],
  )
  const skus = useLiveQuery(() => (id ? db.skus.where('styleId').equals(id).toArray() : []), [id]) ?? []
  const samples = useLiveQuery(() => (id ? db.samples.where('styleId').equals(id).toArray() : []), [id]) ?? []

  if (!style) {
    return (
      <Card className="p-8">
        <EmptyState
          title="Style not found"
          description="The requested garment style record could not be loaded from local storage."
          action={
            <Link to="/styles">
              <Button variant="outline">Back to Style Catalogue</Button>
            </Link>
          }
        />
      </Card>
    )
  }

  const handlePrintSpec = async () => {
    await exportToPDF({
      filename: `${style.refNumber}-tech-pack.pdf`,
      title: `Technical Specification Sheet — ${style.refNumber}`,
      subtitle: style.styleName,
      meta: [
        { label: 'Buyer', value: buyer?.name ?? '—' },
        { label: 'Season', value: style.season },
        { label: 'Fabric', value: `${style.mainFabric} ${style.gsm} GSM` },
        { label: 'SMV', value: `${style.smv} min` },
      ],
      columns: [
        { header: 'Measurement Point', key: 'point' },
        { header: 'Method', key: 'methodRef' },
        { header: 'Tol (+/−)', key: 'tol' },
        ...style.sizeRange.map((s) => ({ header: s, key: s })),
      ],
      rows: (techPack?.measurements ?? []).map((m) => ({
        point: m.point,
        methodRef: m.methodRef,
        tol: `+${m.tolPlus}/-${m.tolMinus} ${m.unit}`,
        ...Object.fromEntries(style.sizeRange.map((s) => [s, m.sizes[s] ?? '—'])),
      })),
    })
  }

  return (
    <div className="space-y-5">
      <div className="no-print">
        <Link to="/styles" className="inline-flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Style Catalogue
        </Link>
      </div>

      <PageHeader
        title={`${style.refNumber} — ${style.styleName}`}
        description={`${style.category} · ${style.season} · ${buyer?.name ?? 'Unknown Buyer'}`}
        badge={<StatusBadge status={style.status} />}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handlePrintSpec}>
              <FileText className="h-3.5 w-3.5" /> Export Tech Pack PDF
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" /> Print
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 flex flex-col gap-3">
          <div
            className="h-36 rounded-[8px] border border-black/10 flex flex-col items-center justify-center text-white"
            style={{ backgroundColor: style.imageColorHex }}
          >
            <div className="font-mono-ref text-xs opacity-80">{style.refNumber}</div>
            <div className="text-base font-semibold mt-1 px-3 text-center">{style.styleName}</div>
            <div className="text-[11px] opacity-80 mt-0.5">{style.fit} · {style.gsm} GSM</div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded bg-[var(--color-bg)] p-2">
              <div className="text-[10px] text-[var(--color-text-muted)]">Approved Cost</div>
              <div className="font-semibold tabular-nums">{formatINR(style.approvedCostPaise)}</div>
            </div>
            <div className="rounded bg-[var(--color-bg)] p-2">
              <div className="text-[10px] text-[var(--color-text-muted)]">Target Price</div>
              <div className="font-semibold tabular-nums text-[var(--color-primary)]">{formatINR(style.targetPricePaise)}</div>
            </div>
            <div className="rounded bg-[var(--color-bg)] p-2">
              <div className="text-[10px] text-[var(--color-text-muted)]">Style SMV</div>
              <div className="font-semibold tabular-nums">{style.smv} min</div>
            </div>
            <div className="rounded bg-[var(--color-bg)] p-2">
              <div className="text-[10px] text-[var(--color-text-muted)]">Sample Status</div>
              <div className="font-semibold">{style.sampleStatus}</div>
            </div>
          </div>
        </Card>

        <Card className="p-4 lg:col-span-2 space-y-4">
          <div>
            <h2 className="text-sm font-semibold mb-2">Fabric &amp; Construction Specifications</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div><span className="text-[var(--color-text-muted)]">Main Fabric:</span> <span className="font-medium">{style.mainFabric} ({style.gsm} GSM)</span></div>
              <div><span className="text-[var(--color-text-muted)]">Composition:</span> <span className="font-medium">{style.composition}</span></div>
              <div><span className="text-[var(--color-text-muted)]">Merchandiser:</span> <span className="font-medium">{style.merchandiser}</span></div>
              <div><span className="text-[var(--color-text-muted)]">Tech Pack:</span> <span className="font-mono-ref font-medium">{techPack?.refNumber ?? 'Pending'}</span></div>
            </div>
            <p className="text-xs text-[var(--color-text-secondary)] mt-2">{style.constructionNotes}</p>
            <p className="text-xs text-[var(--color-text-muted)] mt-1"><strong>Packing:</strong> {style.packingRequirement}</p>
          </div>
          <div>
            <h2 className="text-sm font-semibold mb-2">Colourways (Visual Reference Only)</h2>
            <div className="flex flex-wrap gap-2">
              {style.colourways.map((c) => (
                <div key={c.id} className="rounded-[6px] border border-[var(--color-border)] px-2.5 py-1.5 flex items-center gap-2 text-xs">
                  <Swatch hex={c.hex} label={c.name} />
                  <span className="text-[10px] font-mono-ref text-[var(--color-text-muted)]">{c.buyerRef}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h2 className="text-sm font-semibold mb-1.5">Size Range</h2>
            <div className="flex flex-wrap gap-1.5">
              {style.sizeRange.map((s) => (
                <Badge key={s}>{s}</Badge>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {techPack && (
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold">Measurement Specification Chart ({techPack.refNumber})</h2>
              <p className="text-xs text-[var(--color-text-muted)]">Buyer-specific fictional garment specs (cm) with tolerances</p>
            </div>
            <StatusBadge status={techPack.status} />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]">
                  <th className="px-3 py-2 text-left">Measurement Point</th>
                  <th className="px-3 py-2 text-left">Method</th>
                  <th className="px-3 py-2 text-center">Tol (+/−)</th>
                  {style.sizeRange.map((s) => (
                    <th key={s} className="px-3 py-2 text-right">{s}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {techPack.measurements.map((m) => (
                  <tr key={m.point}>
                    <td className="px-3 py-2 font-medium">{m.point}</td>
                    <td className="px-3 py-2 text-[var(--color-text-muted)]">{m.methodRef}</td>
                    <td className="px-3 py-2 text-center tabular-nums">+{m.tolPlus}/−{m.tolMinus} {m.unit}</td>
                    {style.sizeRange.map((s) => (
                      <td key={s} className="px-3 py-2 text-right tabular-nums font-medium">{m.sizes[s] ?? '—'}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h2 className="text-sm font-semibold mb-2">Bill of Materials ({bom?.refNumber ?? 'N/A'})</h2>
          {bom ? (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]">
                    <th className="px-2.5 py-1.5 text-left">Material</th>
                    <th className="px-2.5 py-1.5 text-right">Cons.</th>
                    <th className="px-2.5 py-1.5 text-center">Basis</th>
                    <th className="px-2.5 py-1.5 text-right">Waste %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {bom.lines.map((l) => (
                    <tr key={l.id}>
                      <td className="px-2.5 py-1.5 font-medium">{l.materialName}</td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">{l.consumptionPerGarment} {l.unit}</td>
                      <td className="px-2.5 py-1.5 text-center">{l.basis}</td>
                      <td className="px-2.5 py-1.5 text-right tabular-nums">{l.wastePct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-[var(--color-text-muted)]">No BOM linked yet.</p>
          )}
        </Card>

        <Card className="p-4">
          <h2 className="text-sm font-semibold mb-2">Sample History ({samples.length}) &amp; SKUs ({skus.length})</h2>
          <div className="space-y-2 max-h-56 overflow-y-auto">
            {samples.map((smp) => (
              <div key={smp.id} className="flex items-center justify-between text-xs py-1.5 border-b border-[var(--color-border)]">
                <div>
                  <span className="font-mono-ref font-semibold text-[var(--color-primary)] mr-2">{smp.refNumber}</span>
                  <span>{smp.sampleType} ({smp.colour}/{smp.size})</span>
                </div>
                <StatusBadge status={smp.status} />
              </div>
            ))}
            {samples.length === 0 && (
              <p className="text-xs text-[var(--color-text-muted)]">No sample requests recorded yet.</p>
            )}
          </div>
          {skus.length > 0 && (
            <div className="mt-3 pt-2 border-t border-[var(--color-border)] text-[11px] text-[var(--color-text-muted)]">
              Generated {formatNumber(skus.length)} unique active SKU combinations.
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
