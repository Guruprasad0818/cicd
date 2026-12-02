import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.use(helmet())
  const allowedOrigins = process.env.CORS_ORIGIN?.split(',').map(origin => origin.trim()).filter(Boolean)
  app.use(cors({
    origin(origin, callback) {
      if (!origin || (allowedOrigins && allowedOrigins.includes(origin))) return callback(null, true)
      return callback(null, false)
    },
    credentials: false,
  }))
  app.use(express.json({ limit: '32kb' }))

  app.use('/api/auth', rateLimit({ windowMs: 60_000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false }))
  app.use('/api/profile', rateLimit({ windowMs: 60_000, limit: 100, standardHeaders: 'draft-7', legacyHeaders: false }))
  app.use('/api/requests', rateLimit({ windowMs: 60_000, limit: 100, standardHeaders: 'draft-7', legacyHeaders: false }))
  app.use('/api/notifications', rateLimit({ windowMs: 60_000, limit: 100, standardHeaders: 'draft-7', legacyHeaders: false }))

  async function forward(target, req, res) {
    try {
      const targetUrl = new URL(req.originalUrl, target)
      const headers = {}
      for (const name of ['authorization', 'content-type', 'accept']) {
        if (req.headers[name]) headers[name] = req.headers[name]
      }

      const method = req.method
      const upstream = await fetch(targetUrl, {
        method,
        headers,
        body: ['GET', 'HEAD'].includes(method) ? undefined : JSON.stringify(req.body),
      })

      res.status(upstream.status)
      const contentType = upstream.headers.get('content-type')
      if (contentType) res.setHeader('content-type', contentType)
      if (upstream.status === 204) return res.send()
      return res.send(await upstream.text())
    } catch (error) {
      console.error('Gateway forwarding error:', error.message)
      return res.status(502).json({ error: 'Upstream service unavailable' })
    }
  }

  app.use('/api/auth', (req, res) => forward(process.env.USER_SERVICE_URL, req, res))
  app.use('/api/profile', (req, res) => forward(process.env.USER_SERVICE_URL, req, res))
  app.use('/api/requests', (req, res) => forward(process.env.REQUEST_SERVICE_URL, req, res))
  app.use('/api/notifications', (req, res) => forward(process.env.NOTIFICATION_SERVICE_URL, req, res))

  app.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'api-gateway',
      services: {
        users: process.env.USER_SERVICE_URL,
        requests: process.env.REQUEST_SERVICE_URL,
        notifications: process.env.NOTIFICATION_SERVICE_URL,
      },
    })
  })

  app.use((req, res) => res.status(404).json({ error: 'Route not found' }))

  return app
}
