import { validationResult } from 'express-validator'

export function validate(req, res, next) {
  const result = validationResult(req)
  if (!result.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      details: result.array().map(issue => ({ field: issue.path, message: issue.msg })),
    })
  }
  next()
}
