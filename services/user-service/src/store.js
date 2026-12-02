import pg from 'pg'

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required')
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 })

function publicRow(row) {
  if (!row) return null
  return {
    id: String(row.id),
    name: row.name,
    email: row.email,
    role: row.role,
    location: row.location,
    bloodGroup: row.blood_group,
    hospitalName: row.hospital_name,
    verified: row.verified,
    active: row.active,
    createdAt: row.created_at?.toISOString?.() || row.created_at,
  }
}

export async function createUser(input) {
  const existing = await pool.query('SELECT 1 FROM users WHERE email = $1', [input.email.toLowerCase()])
  if (existing.rowCount) return null
  const result = await pool.query(`
    INSERT INTO users (name, email, password_hash, role, location, blood_group, hospital_name)
    VALUES ($1,$2,$3,$4,$5,$6,$7)
    RETURNING *
  `, [input.name, input.email.toLowerCase(), input.passwordHash, input.role, input.location,
    input.role === 'donor' ? input.bloodGroup : null,
    input.role === 'hospital' ? input.hospitalName : null])
  return publicRow(result.rows[0])
}

export async function findUserByEmail(email) {
  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()])
  const row = result.rows[0]
  if (!row) return null
  return { ...publicRow(row), passwordHash: row.password_hash }
}

export async function findPublicUserById(id) {
  const result = await pool.query('SELECT * FROM users WHERE id = $1', [id])
  return publicRow(result.rows[0])
}

export async function listPublicUsers() {
  const result = await pool.query('SELECT * FROM users ORDER BY created_at DESC')
  return result.rows.map(publicRow)
}

export async function listMatchingDonors(bloodGroup, location) {
  const compatibleDonors = {
    'O-': ['O-'],
    'O+': ['O-', 'O+'],
    'A-': ['O-', 'A-'],
    'A+': ['O-', 'O+', 'A-', 'A+'],
    'B-': ['O-', 'B-'],
    'B+': ['O-', 'O+', 'B-', 'B+'],
    'AB-': ['O-', 'A-', 'B-', 'AB-'],
    'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  }
  const groups = compatibleDonors[bloodGroup]
  if (!groups) return []

  const result = await pool.query(`
    SELECT id, name, email, location, blood_group, active, verified
    FROM users
    WHERE role = 'donor'
      AND active = TRUE
      AND blood_group = ANY($1::varchar[])
      AND ($2 = '' OR location ILIKE '%' || $2 || '%')
    ORDER BY created_at DESC
  `, [groups, location || ''])

  return result.rows.map(row => ({
    id: String(row.id),
    name: row.name,
    email: row.email,
    location: row.location,
    bloodGroup: row.blood_group,
    active: row.active,
    verified: row.verified,
  }))
}

export async function updateUser(id, updates) {
  const fields = { name: 'name', location: 'location', bloodGroup: 'blood_group', hospitalName: 'hospital_name', verified: 'verified', active: 'active' }
  const entries = Object.entries(updates).filter(([key]) => fields[key])
  if (!entries.length) {
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [id])
    return publicRow(result.rows[0])
  }
  const assignments = entries.map(([key], index) => `${fields[key]} = $${index + 1}`)
  const values = entries.map(([, value]) => value)
  const result = await pool.query(`UPDATE users SET ${assignments.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = $${entries.length + 1} RETURNING *`, [...values, id])
  return publicRow(result.rows[0])
}
