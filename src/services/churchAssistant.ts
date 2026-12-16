
export type ChurchAssistantMessage = {
  role: 'user' | 'assistant'
  content: string
}

export type ChurchAssistantRequest = {
  message: string
  history?: ChurchAssistantMessage[]
}

export type ChurchAssistantResponse = {
  answer: string
}

const API_BASE_URL = (
  import.meta.env.VITE_CHURCH_ASSISTANT_API_URL as
    | string
    | undefined
)?.replace(/\/+$/, '')

export async function askChurchAssistant(
  request: ChurchAssistantRequest,
): Promise<ChurchAssistantResponse> {
  if (!API_BASE_URL) {
    throw new Error(
      'The church assistant is not connected to a backend yet.',
    )
  }

  const message = request.message.trim()

  if (!message) {
    throw new Error('Please enter a question.')
  }

  const response = await fetch(
    `${API_BASE_URL}/api/assistant/chat`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        history: request.history ?? [],
      }),
    },
  )

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(
      typeof data.error === 'string'
        ? data.error
        : 'The church assistant could not answer. Please try again.',
    )
  }

  if (typeof data.answer !== 'string') {
    throw new Error('The assistant returned an unexpected response.')
  }

  return { answer: data.answer }
}
