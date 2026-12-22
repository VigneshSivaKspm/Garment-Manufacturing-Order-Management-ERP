import { useState } from 'react'
import { Plus, Copy } from 'lucide-react'
import { calculateMatrixTotals } from '@/domain/calculations'
import type { ColourSizeMatrix } from '@/types/erp'
import { Button, Input } from '@/components/ui/primitives'
import { formatNumber } from '@/utils/format'

export function ColourSizeMatrixEditor({
  colours,
  sizes,
  matrix,
  readOnly = false,
  onChange,
  onAddColour,
  onAddSize,
}: {
  colours: string[]
  sizes: string[]
  matrix: ColourSizeMatrix
  readOnly?: boolean
  onChange?: (next: ColourSizeMatrix) => void
  onAddColour?: (colour: string) => void
  onAddSize?: (size: string) => void
}) {
  const [newColour, setNewColour] = useState('')
  const [newSize, setNewSize] = useState('')

  const { rowTotals, colTotals, grandTotal } = calculateMatrixTotals(matrix, colours, sizes)

  const handleCell = (colour: string, size: string, raw: string) => {
    if (!onChange) return
    const parsed = Math.max(0, Math.floor(Number(raw) || 0))
    onChange({
      ...matrix,
      [colour]: {
        ...(matrix[colour] ?? {}),
        [size]: parsed,
      },
    })
  }

  const copyFirstRowRatio = () => {
    if (!onChange || colours.length < 2) return
    const first = matrix[colours[0]] ?? {}
    const next: ColourSizeMatrix = { ...matrix }
    for (const c of colours.slice(1)) {
      next[c] = { ...first }
    }
    onChange(next)
  }

  return (
    <div className="space-y-2.5">
      {!readOnly && (
        <div className="flex flex-wrap items-center gap-2">
          {onAddColour && (
            <div className="flex items-center gap-1">
              <Input
                value={newColour}
                onChange={(e) => setNewColour(e.target.value)}
                placeholder="Add colour…"
                className="h-8 w-32 text-xs"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const trimmed = newColour.trim()
                  if (trimmed && !colours.includes(trimmed)) {
                    onAddColour(trimmed)
                    setNewColour('')
                  }
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Colour
              </Button>
            </div>
          )}
          {onAddSize && (
            <div className="flex items-center gap-1">
              <Input
                value={newSize}
                onChange={(e) => setNewSize(e.target.value)}
                placeholder="Size (e.g. 3XL)"
                className="h-8 w-28 text-xs"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const trimmed = newSize.trim().toUpperCase()
                  if (trimmed && !sizes.includes(trimmed)) {
                    onAddSize(trimmed)
                    setNewSize('')
                  }
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Size
              </Button>
            </div>
          )}
          {colours.length > 1 && onChange && (
            <Button variant="ghost" size="sm" onClick={copyFirstRowRatio}>
              <Copy className="h-3.5 w-3.5" />
              Copy Row 1 Ratio
            </Button>
          )}
        </div>
      )}

      <div className="overflow-x-auto rounded-[7px] border border-[var(--color-border)]">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]">
              <th className="px-3 py-2 text-left font-semibold border-b border-[var(--color-border)]">Colour</th>
              {sizes.map((s) => (
                <th key={s} className="px-2.5 py-2 text-right font-semibold border-b border-[var(--color-border)] min-w-[72px]">
                  {s}
                </th>
              ))}
              <th className="px-3 py-2 text-right font-semibold border-b border-[var(--color-border)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
                Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {colours.map((c) => (
              <tr key={c} className="bg-[var(--color-surface)]">
                <td className="px-3 py-1.5 font-medium text-[var(--color-text)] whitespace-nowrap">{c}</td>
                {sizes.map((s) => (
                  <td key={s} className="px-1.5 py-1 text-right">
                    {readOnly ? (
                      <span className="tabular-nums px-1.5">{formatNumber(matrix[c]?.[s] ?? 0)}</span>
                    ) : (
                      <Input
                        type="number"
                        min={0}
                        step={1}
                        value={matrix[c]?.[s] ?? 0}
                        onChange={(e) => handleCell(c, s, e.target.value)}
                        className="h-7 w-16 ml-auto text-right text-xs tabular-nums px-2"
                        aria-label={`${c} size ${s} quantity`}
                      />
                    )}
                  </td>
                ))}
                <td className="px-3 py-1.5 text-right font-semibold tabular-nums bg-[var(--color-primary)]/[0.04] text-[var(--color-primary)]">
                  {formatNumber(rowTotals[c] ?? 0)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-[var(--color-surface-secondary)]/80 font-semibold border-t border-[var(--color-border)]">
              <td className="px-3 py-2 text-[var(--color-text)]">Total</td>
              {sizes.map((s) => (
                <td key={s} className="px-2.5 py-2 text-right tabular-nums text-[var(--color-text)]">
                  {formatNumber(colTotals[s] ?? 0)}
                </td>
              ))}
              <td className="px-3 py-2 text-right tabular-nums bg-[var(--color-primary)] text-[var(--color-primary-foreground)]">
                {formatNumber(grandTotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  )
}
