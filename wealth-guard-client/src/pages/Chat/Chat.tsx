import { useState, useRef, useEffect } from 'react'
import { useAuth } from '@context/AuthContext'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CardSkeleton, ChartSkeleton } from '@components/common/LoadingSpinner'
import { api } from '@services/api'
import { Send, Plus, MessageSquare, AlertCircle, ImagePlus, X } from 'lucide-react'

interface ChatMessage {
  id?: string
  role: 'user' | 'assistant'
  content: string
  created_at?: string
}

function renderInlineMarkdown(text: string) {
  const cleaned = text.replace(/<br\s*\/?>/gi, ' ')
  const parts = cleaned.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} className="font-semibold text-white">{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={i} className="px-1.5 py-0.5 rounded bg-white/[0.08] font-mono text-xs text-emerald-300">{part.slice(1, -1)}</code>
    }
    return <span key={i}>{part}</span>
  })
}

function FormattedMessage({ content }: { content: string }) {
  const lines = content.replace(/<br\s*\/?>/gi, '\n').split('\n')
  const elements: JSX.Element[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i].trim()
    if (!line) {
      i++
      continue
    }

    // Markdown table block -> render as clean key/value cards
    if (line.startsWith('|') && line.endsWith('|')) {
      const tableLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim())
        i++
      }
      const rows = tableLines
        .filter((l) => !/^\|[\s\-:|]+\|$/.test(l))
        .map((l) => l.slice(1, -1).split('|').map((c) => c.trim()))
      const dataRows = rows.length > 1 ? rows.slice(1) : rows
      elements.push(
        <div key={`tbl-${i}`} className="my-2 divide-y divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[#0A0C10]/60">
          {dataRows.map((cells, rIdx) => (
            <div key={rIdx} className="px-3 py-2 text-xs leading-relaxed">
              {cells.length >= 2 ? (
                <div className="space-y-0.5">
                  <div className="font-semibold text-emerald-400">{renderInlineMarkdown(cells[0])}</div>
                  <div className="text-zinc-300">{renderInlineMarkdown(cells.slice(1).join(' — '))}</div>
                </div>
              ) : (
                <div className="text-zinc-300">{renderInlineMarkdown(cells[0] || '')}</div>
              )}
            </div>
          ))}
        </div>
      )
      continue
    }

    // Headings
    if (line.startsWith('### ') || line.startsWith('## ') || line.startsWith('# ')) {
      const text = line.replace(/^#{1,3}\s+/, '')
      elements.push(
        <h4 key={`h-${i}`} className="text-sm font-semibold text-white mt-3 mb-1 first:mt-0">
          {renderInlineMarkdown(text)}
        </h4>
      )
      i++
      continue
    }

    // Bullet points
    if (/^[-*•]\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''))
        i++
      }
      elements.push(
        <ul key={`ul-${i}`} className="list-disc pl-5 space-y-1 my-1.5 text-zinc-200">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">{renderInlineMarkdown(item)}</li>
          ))}
        </ul>
      )
      continue
    }

    // Numbered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''))
        i++
      }
      elements.push(
        <ol key={`ol-${i}`} className="list-decimal pl-5 space-y-1 my-1.5 text-zinc-200">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">{renderInlineMarkdown(item)}</li>
          ))}
        </ol>
      )
      continue
    }

    elements.push(
      <p key={`p-${i}`} className="leading-relaxed my-1.5 first:mt-0 last:mb-0">
        {renderInlineMarkdown(line)}
      </p>
    )
    i++
  }

  return <div className="space-y-1 text-sm">{elements}</div>
}

export function Chat() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [selectedSessionId, setSelectedSessionId] = useState<string>('active')
  const [input, setInput] = useState('')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const {
    data: sessions,
    isLoading: sessionsLoading,
    refetch: refetchSessions,
  } = useQuery({
    queryKey: ['chat-sessions', user?.id],
    queryFn: () => api.getChatSessions(),
    enabled: !!user,
  })

  const {
    data: activeSession,
    isLoading: sessionLoading,
    refetch: refetchSession,
  } = useQuery({
    queryKey: ['chat-session', selectedSessionId, user?.id],
    queryFn: () => api.getChatSession(selectedSessionId),
    enabled: !!user,
  })

  const createSessionMutation = useMutation({
    mutationFn: (title?: string) => api.createChatSession(title),
    onSuccess: (newSession: any) => {
      if (newSession?.id) {
        setSelectedSessionId(newSession.id)
      }
      refetchSessions()
      refetchSession()
    },
  })

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      return api.sendChatMessage(selectedSessionId, content)
    },
    onSuccess: () => {
      setInput('')
      setErrorMsg('')
      refetchSession()
      refetchSessions()
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.detail
      setErrorMsg(typeof detail === 'string' ? detail : 'Failed to get a response from AI Analyst.')
    },
  })

  const importScreenshotMutation = useMutation({
    mutationFn: async ({ file, prompt }: { file: File; prompt?: string }) => {
      return api.uploadChatScreenshot(selectedSessionId, file, prompt)
    },
    onSuccess: () => {
      setSelectedFile(null)
      setInput('')
      setErrorMsg('')
      refetchSession()
      refetchSessions()
      queryClient.invalidateQueries({ queryKey: ['holdings'] })
      queryClient.invalidateQueries({ queryKey: ['portfolios'] })
      queryClient.invalidateQueries({ queryKey: ['networth'] })
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.detail
      setErrorMsg(typeof detail === 'string' ? detail : 'Failed to parse broker screenshot.')
    },
  })

  const messages: ChatMessage[] = activeSession?.messages || []

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  if (sessionsLoading || sessionLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4">
          <CardSkeleton count={4} />
        </div>
        <div className="lg:col-span-8">
          <ChartSkeleton height={420} />
        </div>
      </div>
    )
  }

  const sessionList: any[] = Array.isArray(sessions) ? sessions : []

  const quickPrompts = [
    'Suggest best FD rates for ₹1,00,000',
    'Recommend SIP mutual funds for ₹10,000/month',
    'What is the current market outlook?',
    'Top Indian stock recommendations',
  ]

  return (
    <div className="flex flex-col h-[calc(100vh-128px)] gap-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 flex-1 min-h-0">
        {/* Sidebar Sessions */}
        <div className="md:col-span-3 card flex flex-col min-h-0">
          <div className="card-header py-3.5">
            <h3 className="font-semibold text-white text-xs uppercase tracking-wider">Sessions</h3>
            <button
              className="btn-outline py-1 px-2.5 text-xs"
              onClick={() => createSessionMutation.mutate('New Analysis')}
              disabled={createSessionMutation.isPending}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New</span>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {sessionList.length > 0 ? (
              sessionList.map((s: any) => {
                const isSelected = s.id === selectedSessionId
                return (
                  <button
                    key={s.id}
                    onClick={() => setSelectedSessionId(s.id)}
                    className={`w-full text-left p-3 rounded-lg text-xs transition-colors ${
                      isSelected
                        ? 'bg-white/[0.07] text-white border border-white/[0.1]'
                        : 'text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-200 border border-transparent'
                    }`}
                  >
                    <p className="font-medium truncate">{s.title || 'Conversation'}</p>
                    <p className="text-[10px] text-zinc-500 mt-1 font-mono">
                      {s.message_count ?? 0} messages
                    </p>
                  </button>
                )
              })
            ) : (
              <p className="text-center text-xs text-zinc-500 mt-6">No sessions yet</p>
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="md:col-span-9 card flex flex-col min-h-0">
          <div className="card-header py-3.5">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-semibold text-white">
                {activeSession?.title || 'WealthGuard AI Analyst'}
              </h3>
            </div>
            <span className="text-[11px] font-mono text-emerald-400">Online</span>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length > 0 ? (
              messages.map((msg, index) => (
                <div
                  key={msg.id || index}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-zinc-100 text-zinc-950 font-medium'
                        : 'bg-[#0D1016] text-zinc-200 border border-white/[0.08]'
                    }`}
                  >
                    {msg.role === 'assistant' ? (
                      <FormattedMessage content={msg.content} />
                    ) : (
                      msg.content
                    )}
                    {msg.created_at && (
                      <div
                        className={`text-[10px] mt-1.5 font-mono ${
                          msg.role === 'user' ? 'text-zinc-500 text-right' : 'text-zinc-500'
                        }`}
                      >
                        {new Date(msg.created_at).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-8">
                <h3 className="text-base font-semibold text-white mb-1.5">
                  WealthGuard AI Analyst
                </h3>
                <p className="text-zinc-400 text-xs max-w-sm mb-6">
                  Ask about FD rates, SIP mutual funds, Indian stocks, or market conditions.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-lg">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessageMutation.mutate(prompt)}
                      className="text-left text-xs p-3 rounded-lg bg-[#0D1016] border border-white/[0.08] text-zinc-300 hover:border-white/[0.16] hover:text-white transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {errorMsg && (
            <div className="mx-4 mb-2 p-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Input Area */}
          <div className="p-4 border-t border-white/[0.06] bg-[#0D1016] space-y-2.5">
            {selectedFile && (
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#11141B] border border-emerald-500/30 text-xs">
                <span className="text-emerald-300 truncate">
                  Screenshot ready: <strong className="font-mono">{selectedFile.name}</strong> (will auto-import holdings to Portfolio)
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedFile(null)}
                  className="text-zinc-400 hover:text-white ml-2"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const isBusy = sendMessageMutation.isPending || importScreenshotMutation.isPending
                if (isBusy) return
                if (selectedFile) {
                  importScreenshotMutation.mutate({ file: selectedFile, prompt: input.trim() || undefined })
                } else if (input.trim()) {
                  sendMessageMutation.mutate(input.trim())
                }
              }}
              className="flex gap-2"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) setSelectedFile(f)
                  e.target.value = ''
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={sendMessageMutation.isPending || importScreenshotMutation.isPending}
                className="btn-secondary px-3"
                title="Upload Angel One / Zerodha / Groww holdings screenshot"
              >
                <ImagePlus className="w-4 h-4 text-emerald-400" />
              </button>
              <input
                className="input flex-1"
                type="text"
                placeholder={
                  selectedFile
                    ? 'Optional note, or press Send to import holdings...'
                    : 'Ask about your portfolio, or attach a broker screenshot...'
                }
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sendMessageMutation.isPending || importScreenshotMutation.isPending}
              />
              <button
                type="submit"
                className="btn-primary px-4"
                disabled={
                  sendMessageMutation.isPending ||
                  importScreenshotMutation.isPending ||
                  (!input.trim() && !selectedFile)
                }
              >
                <Send className="w-4 h-4" />
                <span>
                  {importScreenshotMutation.isPending
                    ? 'Importing...'
                    : sendMessageMutation.isPending
                    ? 'Thinking...'
                    : selectedFile
                    ? 'Import'
                    : 'Send'}
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Chat
