import 'dotenv/config'
import { createApp } from './app.js'

const requiredTargets = ['USER_SERVICE_URL', 'REQUEST_SERVICE_URL', 'NOTIFICATION_SERVICE_URL']
for (const name of requiredTargets) {
  if (!process.env[name]) {
    console.error(`${name} is required`)
    process.exit(1)
  }
}

const port = Number(process.env.PORT || 3000)
createApp().listen(port, () => {
  console.log(`API Gateway listening on http://127.0.0.1:${port}`)
})
