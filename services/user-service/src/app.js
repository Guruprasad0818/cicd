import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import authRoutes from './routes/auth.routes.js'
import profileRoutes from './routes/profile.routes.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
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

  app.get('/health', (req, res) => res.json({ status: 'ok', service: 'user-service' }))
  app.use('/api/auth', authRoutes)
  app.use('/api/profile', profileRoutes)

  app.use((req, res) => res.status(404).json({ error: 'Route not found' }))
  app.use((error, req, res, next) => {
    if (process.env.NODE_ENV !== 'test') console.error(error)
    res.status(error.status || 500).json({ error: 'Internal server error' })
  })

  return app
}
