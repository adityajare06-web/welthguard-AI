import { useEffect, useState } from 'react'
import { useAuth } from '@context/AuthContext'
import { useQuery, useMutation } from '@tanstack/react-query'
import { LoadingSpinner } from '@components/common/LoadingSpinner'
import { api } from '@services/api'

export function Chat() {
  const { user } = useAuth()
  const [, setMessages] = useState<any[]>([])
  const [input, setInput] = useState('')

  // Queries
  const { data: sessions, isLoading: sessionsLoading, refetch: refetchSessions } = useQuery({
    queryKey: ['chat-sessions', user?.id],
    queryFn: () => api.getChatSessions(),
    enabled: !!user,
  })

  const { data: activeSession, isLoading: sessionLoading, refetch: refetchSession } = useQuery({
    queryKey: ['chat-session-active', user?.id],
    queryFn: () => api.getChatSession('active'),
    enabled: !!user,
  })

  // Mutations
  const createSessionMutation = useMutation({
    mutationFn: (title?: string) => api.createChatSession(title),
    onSuccess: () => {
      refetchSessions()
      refetchSession()
    },
  })

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      let targetSessionId = activeSession?.id
      if (!targetSessionId) {
        const newSession = await api.createChatSession('New Chat')
        targetSessionId = newSession?.id || 'active'
      }
      return api.sendChatMessage(targetSessionId, content)
    },
    onSuccess: (data: any) => {
      setMessages(prev => [...prev, data])
      setInput('')
      refetchSession()
    },
  })

  // WebSocket for real-time updates
  useEffect(() => {
    if (!user || !user.id) return

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = window.location.hostname === 'localhost' ? 'localhost:8000' : window.location.host
    const wsUrl = `${protocol}//${host}/api/v1/chat/ws?user_id=${user.id}`

    let ws: WebSocket
    try {
      ws = new WebSocket(wsUrl)
      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data)
          setMessages(prev => [...prev, message])
          refetchSession()
        } catch (e) {
          console.error('WS parse error', e)
        }
      }
    } catch (e) {
      console.error('WS connect error', e)
    }

    return () => {
      if (ws) ws.close()
    }
  }, [user?.id, refetchSession])

  const isLoading = sessionsLoading || sessionLoading

  if (isLoading) {
    return <LoadingSpinner fullScreen />
  }

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] gap-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 flex-1 min-h-0">
        {/* Sidebar Sessions */}
        <div className="bg-[#121620] border border-slate-800/80 rounded-2xl overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-800/60 flex justify-between items-center">
            <h3 className="font-bold text-white text-sm">History</h3>
            <button
              className="p-1.5 hover:bg-slate-800 rounded-lg text-sky-400 text-xs font-semibold"
              onClick={() => createSessionMutation.mutate('New Chat')}
              disabled={createSessionMutation.isPending}
            >
              + New
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {sessions?.length > 0 ? (
              sessions.map((s: any, i: number) => (
                <button
                  key={i}
                  className={`w-full text-left p-3 rounded-xl text-sm transition-all duration-200 ${i === 0 ? 'bg-gradient-to-r from-sky-500/20 to-indigo-500/20 text-sky-300 border border-sky-500/30' : 'text-slate-400 hover:bg-slate-800/50'}`}
                >
                  <p className="font-medium truncate text-slate-200">{s.title || 'Conversation'}</p>
                  <p className="text-[10px] opacity-60 mt-1 font-mono">{new Date(s.created_at || Date.now()).toLocaleDateString()}</p>
                </button>
              ))
            ) : (
              <p className="text-center text-xs text-slate-500 mt-4">No chat history</p>
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="bg-[#121620] border border-slate-800/80 rounded-2xl flex flex-col overflow-hidden flex md:col-span-3">
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {activeSession?.messages?.length > 0 ? (
              activeSession.messages.map((msg: any, index: number) => (
                <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white rounded-tr-none shadow-lg shadow-sky-500/20'
                      : 'bg-slate-800 text-slate-100 rounded-tl-none border border-slate-700/60'
                  }`}>
                    {msg.content}
                    <div className="text-[10px] mt-1 opacity-60 text-right">
                      {new Date(msg.created_at || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-8">
                <div className="w-16 h-16 bg-gradient-to-br from-sky-500/20 to-indigo-500/20 rounded-full flex items-center justify-center mb-4 border border-sky-500/30">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-8 h-8 text-sky-400"><path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12c0 5.52 4.48 10 10 10s10-4.48 10-10C22 6.48 17.52 2 12 2zm-1 3a1 1 0 1 0 2 0 1 1 0 0 0-2 0zm7 0a1 1 0 1 0 2 0 1 1 0 0 0-2 0zM12 4a8 8 0 0 1 8 8c0 1.41-.37 2.74-.9 3.95l3.4-3.4A9.4 9.4 0 0 1 20 12a8 8 0 0 1-8 8 8 8 0 0 1-8-8c0-.3.02-.6.05-.89L8.1 16.1A9.4 9.4 0 0 1 12 4z"/></svg>
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Wealth Guard AI Assistant</h3>
                <p className="text-gray-400 text-sm max-w-xs">
                  Ask me about your portfolio, market trends, or how to save more money.
                </p>
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-slate-800/60 bg-[#0A0D14]">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (input.trim()) sendMessageMutation.mutate(input)
              }}
              className="flex gap-2"
            >
              <input
                className="flex-1 bg-[#0A0D14] border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-colors"
                type="text"
                placeholder="Message Wealth Guard AI..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={sendMessageMutation.isPending}
              />
              <button
                type="submit"
                className="bg-gradient-to-r from-sky-500 to-indigo-600 disabled:opacity-50 text-white px-5 py-3 rounded-xl transition-all shadow-lg shadow-sky-500/25 font-medium text-sm"
                disabled={sendMessageMutation.isPending || !input.trim()}
              >
                {sendMessageMutation.isPending ? '...' : 'Send'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Chat