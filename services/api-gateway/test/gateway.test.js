import test from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import http from 'node:http'
import { after } from 'node:test'

const userMock = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json')
  res.statusCode = req.url === '/api/auth/login' ? 401 : 404
  res.end(JSON.stringify(req.url === '/api/auth/login'
    ? { error: 'Invalid email or password' }
    : { error: 'Not found' }))
})
const requestMock = http.createServer((req, res) => {
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify({ requests: [] }))
})
await new Promise(resolve => userMock.listen(0, '127.0.0.1', resolve))
await new Promise(resolve => requestMock.listen(0, '127.0.0.1', resolve))
process.env.USER_SERVICE_URL = `http://127.0.0.1:${userMock.address().port}`
process.env.REQUEST_SERVICE_URL = `http://127.0.0.1:${requestMock.address().port}`
process.env.NOTIFICATION_SERVICE_URL = `http://127.0.0.1:${requestMock.address().port}`
after(() => {
  userMock.close()
  requestMock.close()
})

const { createApp } = await import('../src/app.js')
const app = createApp()

test('gateway health reports configured services', async () => {
  const response = await request(app).get('/health')
  assert.equal(response.status, 200)
  assert.equal(response.body.status, 'ok')
  assert.equal(response.body.service, 'api-gateway')
  assert.equal(response.body.services.users, process.env.USER_SERVICE_URL)
})

test('gateway returns a secure not-found response', async () => {
  const response = await request(app).get('/does-not-exist')
  assert.equal(response.status, 404)
  assert.equal(response.body.error, 'Route not found')
})

test('gateway forwards User Service health-independent routes', async () => {
  const response = await request(app).post('/api/auth/login').send({
    email: 'missing@example.com',
    password: 'incorrect-password',
  })
  assert.equal(response.status, 401)
  assert.equal(response.body.error, 'Invalid email or password')
})

test('gateway forwards Request Service routes', async () => {
  const response = await request(app).get('/api/requests')
  assert.equal(response.status, 200)
  assert.ok(Array.isArray(response.body.requests))
})
