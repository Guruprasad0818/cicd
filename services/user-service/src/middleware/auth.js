import jwt from 'jsonwebtoken'

export function authenticate(req, res, next) {
  const authorization = req.headers.authorization
  if (!authorization?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication token is required' })
  }

  try {
    req.user = jwt.verify(authorization.slice(7), process.env.JWT_SECRET, {
      issuer: 'lifelink-user-service',
      audience: 'lifelink-api',
    })
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token' })
  }
}

export function authenticateService(req, res, next) {
  const authorization = req.headers.authorization
  if (!authorization?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Service authentication token is required' })
  }

  try {
    const payload = jwt.verify(authorization.slice(7), process.env.JWT_SECRET, {
      audience: 'lifelink-user-service',
      issuer: ['lifelink-request-service', 'lifelink-notification-service'],
    })
    if (!['lifelink-request-service', 'lifelink-notification-service'].includes(payload.iss)) {
      return res.status(403).json({ error: 'Untrusted service' })
    }
    if (payload.role !== 'service') {
      return res.status(403).json({ error: 'Invalid service identity' })
    }
    req.service = payload
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired service authentication token' })
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' })
    }
    next()
  }
}
