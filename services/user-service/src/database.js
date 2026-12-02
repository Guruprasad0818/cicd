import pg from 'pg'

export function createDatabasePool() {
  if (!process.env.DATABASE_URL) return null
  return new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30000,
  })
}
