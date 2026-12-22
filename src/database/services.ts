import { db } from './db'
import { uid } from '@/lib/utils'
import { nowISO } from '@/utils/format'

export async function nextRef(key: string, prefix: string, pad = 4): Promise<string> {
  return db.transaction('rw', db.sequenceCounters, async () => {
    const existing = await db.sequenceCounters.get(key)
    const num = existing ? existing.next : 1
    await db.sequenceCounters.put({
      key,
      prefix,
      next: num + 1,
      pad,
    })
    return `${prefix}-${String(num).padStart(pad, '0')}`
  })
}

export async function logActivity(params: {
  user: string
  factoryId: string
  module: string
  recordRef: string
  action: string
  summary: string
}): Promise<void> {
  await db.activityLogs.add({
    id: uid('act'),
    timestamp: nowISO(),
    user: params.user,
    factoryId: params.factoryId,
    module: params.module,
    recordRef: params.recordRef,
    action: params.action,
    summary: params.summary,
  })
}

export async function exportDatabaseBackup(): Promise<string> {
  const payload: Record<string, unknown> = {
    schemaVersion: 1,
    app: 'LEO Garment Manufacturing & Order Management ERP',
    exportedAt: nowISO(),
    tables: {} as Record<string, unknown[]>,
  }
  const tablesObj = payload.tables as Record<string, unknown[]>
  for (const table of db.tables) {
    tablesObj[table.name] = await table.toArray()
  }
  return JSON.stringify(payload, null, 2)
}

export async function restoreDatabaseBackup(jsonText: string): Promise<{ restoredTables: number; totalRecords: number }> {
  const parsed = JSON.parse(jsonText) as { schemaVersion?: number; tables?: Record<string, unknown[]> }
  if (!parsed || typeof parsed !== 'object' || !parsed.tables || typeof parsed.tables !== 'object') {
    throw new Error('Invalid backup format: missing "tables" object.')
  }
  if (parsed.schemaVersion !== 1) {
    throw new Error(`Unsupported schema version: ${String(parsed.schemaVersion)}`)
  }

  let restoredTables = 0
  let totalRecords = 0

  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      const rows = parsed.tables?.[table.name]
      if (Array.isArray(rows)) {
        await table.clear()
        if (rows.length > 0) {
          await table.bulkPut(rows as never[])
        }
        restoredTables++
        totalRecords += rows.length
      }
    }
  })

  return { restoredTables, totalRecords }
}

export async function clearAllDatabaseTables(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear()
    }
  })
}
