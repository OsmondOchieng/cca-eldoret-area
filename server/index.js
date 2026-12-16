
import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import OpenAI from 'openai'
import rateLimit from 'express-rate-limit'

const app = express()
const port = Number(process.env.PORT) || 3001

const frontendUrl = process.env.FRONTEND_URL
const apiKey = process.env.OPENAI_API_KEY
const model = process.env.OPENAI_MODEL || 'gpt-5.5'

app.use(cors({
  origin(origin, callback) {
    // Allow tools such as local server checks with no browser origin.
    if (!origin || origin === frontendUrl) {
      return callback(null, true)
    }

    return callback(new Error('Origin not allowed by CORS'))
  },
}))

app.use(express.json({ limit: '20kb' }))

app.use('/api/assistant', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    error: 'Too many questions. Please wait a little and try again.',
  },
}))

const openai = apiKey ? new OpenAI({ apiKey }) : null

const churchInformation = `
You are the official informational assistant for the Church of Christ in
Africa (CCA), Eldoret Area.

Church motto: Faith | Family | Purpose.

Known church names:
- Kipkaren Church
- Mwangaza Church, Kipkaren Pastorate
- Majengo Church
- King'ong'o Church
- Turbo Church, King'ong'o Pastorate

Known pastorates:
- Kipkaren Pastorate
- King'ong'o Pastorate

Answer politely, clearly, and concisely.
You may answer general questions about Christianity and church life, but
distinguish general guidance from official CCA Eldoret Area information.

Never invent service times, physical addresses, telephone numbers,
leaders' names, event dates, giving/payment details, or church policies.
If the requested official detail is not provided in the information above,
explain that you cannot verify it and suggest contacting the church office
or checking the official website.

Do not claim that a donation has been made or that an event or booking
has been registered. Do not ask visitors for passwords, payment-card
details, or other sensitive information.
`

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    assistantConfigured: Boolean(openai),
  })
})

app.post('/api/assistant/chat', async (req, res) => {
  try {
    if (!openai) {
      return res.status(503).json({
        error: 'The AI assistant is not configured. Add the backend API key.',
      })
    }

    const message =
      typeof req.body?.message === 'string'
        ? req.body.message.trim()
        : ''

    if (!message) {
      return res.status(400).json({
        error: 'Please enter a question.',
      })
    }

    if (message.length > 2000) {
      return res.status(400).json({
        error: 'Your question is too long. Please use fewer than 2,000 characters.',
      })
    }

    const history = Array.isArray(req.body?.history)
      ? req.body.history
          .filter(
            (item) =>
              item &&
              ['user', 'assistant'].includes(item.role) &&
              typeof item.content === 'string',
          )
          .slice(-10)
          .map((item) => ({
            role: item.role,
            content: item.content.slice(0, 2000),
          }))
      : []

    const response = await openai.responses.create({
      model,
      instructions: churchInformation,
      input: [
        ...history,
        { role: 'user', content: message },
      ],
      max_output_tokens: 500,
    })

    const answer = response.output_text?.trim()

    if (!answer) {
      return res.status(502).json({
        error: 'The assistant could not produce an answer. Please try again.',
      })
    }

    return res.json({ answer })
  } catch (error) {
    console.error('Church assistant error:', error)

    return res.status(500).json({
      error: 'The assistant is temporarily unavailable. Please try again later.',
    })
  }
})

app.use((error, _req, res, _next) => {
  if (error.message === 'Origin not allowed by CORS') {
    return res.status(403).json({ error: 'Website origin not allowed.' })
  }

  if (error instanceof SyntaxError) {
    return res.status(400).json({ error: 'Invalid request body.' })
  }

  console.error('Server error:', error)
  return res.status(500).json({ error: 'An unexpected server error occurred.' })
})

app.listen(port, () => {
  console.log(`CCA AI backend running on http://localhost:${port}`)
  console.log(`AI provider configured: ${Boolean(openai)}`)
})
