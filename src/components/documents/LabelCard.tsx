import { QRCodeSVG } from 'qrcode.react'
import { Printer } from 'lucide-react'
import { BRAND } from '@/config/brand'
import { Button } from '@/components/ui/primitives'

export function PrintableLabelCard({
  title,
  reference,
  fields,
  qrValue,
  onPrint,
}: {
  title: string
  reference: string
  fields: Array<{ label: string; value: string }>
  qrValue: string
  onPrint?: () => void
}) {
  return (
    <div className="space-y-3">
      <div className="rounded-[8px] border-2 border-[var(--color-primary)] bg-white text-[#232B36] p-4 max-w-md mx-auto">
        <div className="flex items-center justify-between border-b border-[#DFE3E7] pb-2.5 mb-3">
          <div className="flex items-center gap-2">
            <img src={BRAND.logoLocal} alt={BRAND.company} className="h-8 w-8 object-contain" />
            <div>
              <div className="text-xs font-bold text-[#253B67]">{BRAND.shortName}</div>
              <div className="text-[10px] text-[#566170]">{title}</div>
            </div>
          </div>
          <div className="font-mono-ref text-xs font-semibold bg-[#253B67] text-white px-2 py-0.5 rounded">
            {reference}
          </div>
        </div>
        <div className="flex gap-4 items-center">
          <div className="flex-1 grid grid-cols-2 gap-y-2 gap-x-3 text-[11px]">
            {fields.map((f) => (
              <div key={f.label}>
                <div className="text-[#697582] text-[10px] uppercase">{f.label}</div>
                <div className="font-semibold text-[#232B36] truncate">{f.value}</div>
              </div>
            ))}
          </div>
          <div className="shrink-0 p-1.5 border border-[#DFE3E7] rounded bg-white">
            <QRCodeSVG value={qrValue} size={78} level="M" />
          </div>
        </div>
        <div className="mt-3 pt-2 border-t border-[#DFE3E7] flex items-center justify-between text-[9.5px] text-[#697582]">
          <span>Local traceability reference (demo)</span>
          <span>Powered by {BRAND.company}</span>
        </div>
      </div>
      <div className="flex justify-center no-print">
        <Button size="sm" onClick={onPrint ?? (() => window.print())}>
          <Printer className="h-3.5 w-3.5" />
          Print Label Card
        </Button>
      </div>
    </div>
  )
}
