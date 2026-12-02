import { Router } from 'express'
import { body } from 'express-validator'
import { authenticate, authenticateService, authorize } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { findPublicUserById, updateUser, listPublicUsers, listMatchingDonors } from '../store.js'

const router = Router()

router.get('/', authenticate, async (req, res) => {
  const user = await findPublicUserById(req.user.sub)
  if (!user) return res.status(404).json({ error: 'User not found' })
  res.json({ user })
})

router.get('/internal/donors', authenticateService, async (req, res) => {
  const bloodGroup = String(req.query.bloodGroup || '')
  const location = String(req.query.location || '')
  res.json({ donors: await listMatchingDonors(bloodGroup, location) })
})

router.get('/internal/users/:id', authenticateService, async (req, res) => {
  const user = await findPublicUserById(req.params.id)
  if (!user) return res.status(404).json({ error: 'User not found' })
  res.json({ user })
})

router.patch('/', authenticate, [
  body('name').optional().trim().isLength({ min: 2, max: 100 }),
  body('location').optional().trim().isLength({ min: 2, max: 100 }),
  body('bloodGroup').optional().isIn(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']),
  body('hospitalName').optional().trim().isLength({ max: 150 }),
  body('role').not().exists().withMessage('Role cannot be changed from profile'),
  body('verified').not().exists().withMessage('Verification status cannot be changed from profile'),
  body('active').not().exists().withMessage('Account status cannot be changed from profile'),
  body('email').not().exists().withMessage('Email cannot be changed from profile'),
], validate, async (req, res) => {
  const existing = await findPublicUserById(req.user.sub)
  if (!existing) return res.status(404).json({ error: 'User not found' })

  if (existing.role === 'hospital' && req.body.bloodGroup) {
    return res.status(400).json({ error: 'Hospital accounts cannot set a blood group' })
  }
  if (existing.role === 'donor' && req.body.hospitalName) {
    return res.status(400).json({ error: 'Donor accounts cannot set a hospital name' })
  }

  const allowedKeys = existing.role === 'donor'
    ? ['name', 'location', 'bloodGroup']
    : existing.role === 'hospital'
      ? ['name', 'location', 'hospitalName']
      : ['name', 'location']
  const updates = Object.fromEntries(
    Object.entries(req.body).filter(([key]) => allowedKeys.includes(key)),
  )
  const user = await updateUser(req.user.sub, updates)
  if (!user) return res.status(404).json({ error: 'User not found' })
  res.json({ user })
})

router.get('/users', authenticate, authorize('admin'), async (req, res) => {
  res.json({ users: await listPublicUsers() })
})

router.patch('/users/:id', authenticate, authorize('admin'), [
  body('verified').optional().isBoolean(),
  body('active').optional().isBoolean(),
], validate, async (req, res) => {
  const user = await updateUser(req.params.id, req.body)
  if (!user) return res.status(404).json({ error: 'User not found' })
  res.json({ user })
})

export default router
