
import { useState, type FormEvent } from 'react'
import {
  askChurchAssistant,
  type ChurchAssistantMessage,
} from '../services/churchAssistant'

export default function ChurchAssistantWidget() {
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [messages, setMessages] = useState<ChurchAssistantMessage[]>([
    {
      role: 'assistant',
      content:
        "Welcome to CCA Eldoret Area! I'm your church information assistant. How can I help you today?",
    },
  ])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const question = input.trim()

    if (!question || isLoading) return

    const previousMessages = messages
    const userMessage: ChurchAssistantMessage = {
      role: 'user',
      content: question,
    }

    setMessages([...previousMessages, userMessage])
    setInput('')
    setError('')
    setIsLoading(true)

    try {
      const result = await askChurchAssistant({
        message: question,
        history: previousMessages,
      })

      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content: result.answer,
        },
      ])
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-[100]">
      {isOpen && (
        <section
          aria-label="CCA Church Assistant"
          className="mb-3 flex h-[min(560px,75vh)] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <header className="flex items-center justify-between bg-[#123B63] px-4 py-4 text-white">
            <div>
              <p className="font-semibold">CCA Church Assistant</p>
              <p className="mt-1 text-xs text-white/80">
                Faith | Family | Purpose
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
              className="rounded-lg px-3 py-2 text-xl hover:bg-white/10"
            >
              ×
            </button>
          </header>

          <div
            aria-live="polite"
            className="flex-1 space-y-4 overflow-y-auto bg-slate-50 p-4"
          >
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`flex ${
                  message.role === 'user'
                    ? 'justify-end'
                    : 'justify-start'
                }`}
              >
                <div
                  className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-3 py-3 text-sm leading-6 ${
                    message.role === 'user'
                      ? 'rounded-br-sm bg-[#123B63] text-white'
                      : 'rounded-bl-sm border border-slate-200 bg-white text-slate-800'
                  }`}
                >
                  {message.content}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-500">
                Preparing an answer...
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="border-t border-slate-200 bg-white p-3"
          >
            <label
              htmlFor="cca-assistant-question"
              className="mb-2 block text-xs font-medium text-slate-600"
            >
              Ask us a question
            </label>

            <div className="flex items-end gap-2">
              <textarea
                id="cca-assistant-question"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (
                    event.key === 'Enter' &&
                    !event.shiftKey &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault()
                    event.currentTarget.form?.requestSubmit()
                  }
                }}
                placeholder="e.g. Which churches are in the Eldoret Area?"
                rows={2}
                maxLength={2000}
                disabled={isLoading}
                className="min-w-0 flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#D81B60] focus:ring-1 focus:ring-[#D81B60] disabled:bg-slate-100"
              />

              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                className="rounded-xl bg-[#D81B60] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#b81750] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Send
              </button>
            </div>

            <p className="mt-2 text-[11px] text-slate-500">
              Please verify important church details with the church office.
            </p>
          </form>
        </section>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setIsOpen((open) => !open)}
          aria-label={
            isOpen ? 'Close church assistant' : 'Open church assistant'
          }
          aria-expanded={isOpen}
          className="flex items-center gap-2 rounded-full bg-[#D81B60] px-5 py-4 font-semibold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-[#b81750]"
        >
          <span aria-hidden="true">✦</span>
          <span>{isOpen ? 'Close chat' : 'Ask CCA AI'}</span>
        </button>
      </div>
    </div>
  )
}
