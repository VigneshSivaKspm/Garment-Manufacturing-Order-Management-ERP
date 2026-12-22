import React, { useMemo, useState } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  X,
} from 'lucide-react'
import { Button, Input, Select, EmptyState } from '@/components/ui/primitives'
import { exportToCSV, exportToExcel, exportToPDF, type ExportColumn } from '@/utils/exports'
import { useAppStore } from '@/stores/appStore'
import { toast } from 'sonner'

export interface DataTableProps<T extends object> {
  data: T[]
  columns: ColumnDef<T, unknown>[]
  title?: string
  searchPlaceholder?: string
  exportColumns?: ExportColumn[]
  mapExportRow?: (row: T) => Record<string, unknown>
  onRowClick?: (row: T) => void
  statusFilterOptions?: string[]
  statusAccessor?: (row: T) => string
  toolbarExtra?: React.ReactNode
  defaultPageSize?: number
  emptyTitle?: string
  emptyDescription?: string
}

export function DataTable<T extends object>({
  data,
  columns,
  title = 'Records',
  searchPlaceholder = 'Search records…',
  exportColumns,
  mapExportRow,
  onRowClick,
  statusFilterOptions,
  statusAccessor,
  toolbarExtra,
  defaultPageSize = 15,
  emptyTitle = 'No matching records found',
  emptyDescription = 'Try adjusting your search or filter criteria, or create a new record.',
}: DataTableProps<T>) {
  const density = useAppStore((s) => s.tableDensity)
  const [globalFilter, setGlobalFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [sorting, setSorting] = useState<SortingState>([])

  const filteredData = useMemo(() => {
    if (!statusFilter || statusFilter === 'ALL' || !statusAccessor) return data
    return data.filter((row) => statusAccessor(row) === statusFilter)
  }, [data, statusFilter, statusAccessor])

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: defaultPageSize } },
  })

  const rowsForExport = () => {
    const visible = table.getFilteredRowModel().rows.map((r) => r.original)
    if (mapExportRow) return visible.map(mapExportRow)
    return visible as unknown as Record<string, unknown>[]
  }

  const colsForExport: ExportColumn[] = useMemo(() => {
    if (exportColumns) return exportColumns
    return columns
      .map((c) => {
        const key = 'accessorKey' in c && typeof c.accessorKey === 'string' ? c.accessorKey : c.id ?? ''
        const header = typeof c.header === 'string' ? c.header : key
        return { key, header }
      })
      .filter((c) => Boolean(c.key))
  }, [exportColumns, columns])

  const handleCSV = () => {
    exportToCSV(`${title.toLowerCase().replace(/\s+/g, '-')}.csv`, colsForExport, rowsForExport())
    toast.success(`Exported ${title} to CSV`)
  }

  const handleExcel = async () => {
    await exportToExcel(`${title.toLowerCase().replace(/\s+/g, '-')}.xlsx`, title, colsForExport, rowsForExport())
    toast.success(`Exported ${title} to Excel`)
  }

  const handlePDF = async () => {
    await exportToPDF({
      filename: `${title.toLowerCase().replace(/\s+/g, '-')}.pdf`,
      title,
      columns: colsForExport.slice(0, 8),
      rows: rowsForExport().slice(0, 150),
      meta: [{ label: 'Records', value: String(table.getFilteredRowModel().rows.length) }],
    })
    toast.success(`Exported ${title} to PDF`)
  }

  return (
    <div className="rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden">
      {/* Toolbar */}
      <div className="flex flex-col gap-2.5 p-3.5 border-b border-[var(--color-border)] lg:flex-row lg:items-center lg:justify-between no-print">
        <div className="flex items-center gap-2 flex-wrap flex-1">
          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <Input
              value={globalFilter ?? ''}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder={searchPlaceholder}
              className="pl-8 h-8 text-xs"
            />
            {globalFilter && (
              <button
                type="button"
                onClick={() => setGlobalFilter('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          {statusFilterOptions && statusAccessor && (
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 text-xs w-44"
              aria-label="Filter by status"
            >
              <option value="ALL">All Statuses</option>
              {statusFilterOptions.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </Select>
          )}
          {(globalFilter || statusFilter !== 'ALL') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setGlobalFilter('')
                setStatusFilter('ALL')
              }}
            >
              Clear Filters
            </Button>
          )}
          {toolbarExtra}
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button variant="outline" size="sm" onClick={handleCSV} title="Export CSV">
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">CSV</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handleExcel} title="Export Excel">
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Excel</span>
          </Button>
          <Button variant="outline" size="sm" onClick={handlePDF} title="Export PDF">
            <FileText className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">PDF</span>
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()} title="Print table">
            <Printer className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table
          className={`w-full text-left border-collapse ${density === 'compact' ? 'density-compact' : 'density-comfortable'}`}
        >
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-[var(--color-border)] bg-[var(--color-surface-secondary)]/70">
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort()
                  return (
                    <th
                      key={header.id}
                      onClick={canSort ? header.column.getToggleSortingHandler() : undefined}
                      className={`px-3 text-[11.5px] font-semibold uppercase tracking-wider text-[var(--color-text-secondary)] whitespace-nowrap ${
                        canSort ? 'cursor-pointer select-none hover:text-[var(--color-text)]' : ''
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {canSort && <ArrowUpDown className="h-3 w-3 opacity-45" />}
                      </span>
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length}>
                  <EmptyState title={emptyTitle} description={emptyDescription} />
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                  className={`text-[12.5px] text-[var(--color-text)] transition-colors ${
                    onRowClick ? 'cursor-pointer hover:bg-[var(--color-primary)]/[0.04]' : 'hover:bg-[var(--color-surface-secondary)]/35'
                  }`}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3 whitespace-nowrap">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between px-3.5 py-2.5 border-t border-[var(--color-border)] text-xs text-[var(--color-text-secondary)] no-print">
        <div className="flex items-center gap-2">
          <span>
            Showing{' '}
            <strong className="text-[var(--color-text)] tabular-nums">
              {table.getFilteredRowModel().rows.length === 0
                ? 0
                : table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}
            </strong>{' '}
            –{' '}
            <strong className="text-[var(--color-text)] tabular-nums">
              {Math.min(
                (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize,
                table.getFilteredRowModel().rows.length,
              )}
            </strong>{' '}
            of{' '}
            <strong className="text-[var(--color-text)] tabular-nums">
              {table.getFilteredRowModel().rows.length}
            </strong>
          </span>
          <Select
            value={String(table.getState().pagination.pageSize)}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            className="h-7 w-[72px] text-xs px-2"
            aria-label="Rows per page"
          >
            {[10, 15, 25, 50, 100].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </Button>
          <span className="px-2 tabular-nums">
            Page {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
