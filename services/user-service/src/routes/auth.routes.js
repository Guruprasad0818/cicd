import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { body } from 'express-validator'
import { validate } from '../middleware/validate.js'
import { authenticate } from '../middleware/auth.js'
import { createUser, findUserByEmail, findPublicUserById } from '../store.js'

const router = Router()
const bloodGroups = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']

router.post('/register', [
  body('name').trim().isLength({ min: 2, max: 100 }),
  body('email').trim().isEmail().normalizeEmail(),
  body('password')
    .isLength({ min: 12, max: 72 })
    .matches(/[a-z]/)
    .matches(/[A-Z]/)
    .matches(/[0-9]/)
    .matches(/[^A-Za-z0-9]/),
  body('role').isIn(['donor', 'hospital']),
  body('location').trim().isLength({ min: 2, max: 100 }),
  body('bloodGroup').optional().isIn(bloodGroups),
  body('hospitalName').optional().trim().isLength({ max: 150 }),
], validate, async (req, res, next) => {
  try {
    if (req.body.role === 'donor' && !bloodGroups.includes(req.body.bloodGroup)) {
      return res.status(400).json({ error: 'A valid blood group is required for donors' })
    }
    if (req.body.role === 'hospital' && !req.body.hospitalName) {
      return res.status(400).json({ error: 'Hospital name is required' })
    }
    const passwordHash = await bcrypt.hash(req.body.password, 12)
    const user = await createUser({ ...req.body, passwordHash })
    if (!user) return res.status(409).json({ error: 'An account already exists with this email' })
    const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '8h',
      issuer: 'lifelink-user-service',
      audience: 'lifelink-api',
    })
    res.status(201).json({ token, user })
  } catch (error) { next(error) }
})

router.post('/login', [
  body('email').trim().isEmail().normalizeEmail(),
  body('password').isString().isLength({ min: 1, max: 72 }),
], validate, async (req, res, next) => {
  try {
    const user = await findUserByEmail(req.body.email)
    const valid = user && user.active && await bcrypt.compare(req.body.password, user.passwordHash)
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' })
    const token = jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
      expiresIn: '8h',
      issuer: 'lifelink-user-service',
      audience: 'lifelink-api',
    })
    const { passwordHash, ...publicUser } = user
    res.json({ token, user: publicUser })
  } catch (error) { next(error) }
})

router.get('/me', authenticate, async (req, res) => {
  const user = await findPublicUserById(req.user.sub)
  if (!user) return res.status(404).json({ error: 'User not found' })
  res.json({ user })
})

export default router
