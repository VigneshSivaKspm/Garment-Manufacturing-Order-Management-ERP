import { describe, it, expect } from 'vitest'
import { db } from '@/database/db'
import { ensureSeeded } from '@/database/seed'
import { exportDatabaseBackup, restoreDatabaseBackup } from '@/database/services'

describe('Dexie Database Seeding & Backup/Restore', () => {
  it('seeds coherent interconnected garment manufacturing records and roundtrips backup', async () => {
    const seeded = await ensureSeeded(true)
    expect(seeded).toBe(true)

    const factoryCount = await db.factories.count()
    const buyerCount = await db.buyers.count()
    const styleCount = await db.styles.count()
    const orderCount = await db.salesOrders.count()
    const bundleCount = await db.garmentBundles.count()
    const cartonCount = await db.cartons.count()

    expect(factoryCount).toBe(5)
    expect(buyerCount).toBe(25)
    expect(styleCount).toBe(40)
    expect(orderCount).toBe(30)
    expect(bundleCount).toBe(120)
    expect(cartonCount).toBe(60)

    const backupJson = await exportDatabaseBackup()
    const parsed = JSON.parse(backupJson) as { schemaVersion: number }
    expect(parsed.schemaVersion).toBe(1)

    const restoreResult = await restoreDatabaseBackup(backupJson)
    expect(restoreResult.restoredTables).toBeGreaterThan(20)
    expect(restoreResult.totalRecords).toBeGreaterThan(500)
  })
})
