import React, { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Send, ArrowLeft, Play, Clock, Sparkles } from 'lucide-react'
import ReactPlayer from 'react-player'
import api from '../services/api'

interface ChatMessage {
  role: 'user' | 'ai';
  content: string;
}

const FileDetails = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const playerRef = useRef<ReactPlayer>(null)
  const chatEndRef = useRef<HTMLDivElement>(null)
  
  const [question, setQuestion] = useState("")
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [socket, setSocket] = useState<WebSocket | null>(null)

  const { data: file } = useQuery({
    queryKey: ['file', id],
    queryFn: () => api.get(`/upload/`).then(res => res.data.find((f: any) => f.id === id))
  })

  // To properly implement this, we need the media stream backend setup
  // For now, assume a structure
  const transcriptData = { transcript: file?.transcript || [] }

  useEffect(() => {
    // Setup WebSocket
    const wsUrl = import.meta.env.VITE_WS_URL || `ws://${window.location.host}/api/v1`
    const ws = new WebSocket(`${wsUrl}/chat/stream/${id}`)
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.type === 'content') {
        setChatHistory(prev => {
          const last = prev[prev.length - 1]
          if (last && last.role === 'ai') {
            return [...prev.slice(0, -1), { ...last, content: last.content + data.token }]
          }
          return [...prev, { role: 'ai', content: data.token }]
        })
      } else if (data.type === 'end') {
        setIsStreaming(false)
      }
    }

    setSocket(ws)
    return () => ws.close()
  }, [id])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatHistory])

  const handleSend = () => {
    if (!question.trim() || isStreaming || !socket) return
    
    setChatHistory(prev => [...prev, { role: 'user', content: question }])
    socket.send(JSON.stringify({ question }))
    setQuestion("")
    setIsStreaming(true)
  }

  const seekTo = (timestamp: number) => {
    if (playerRef.current) {
      playerRef.current.seekTo(timestamp, 'seconds')
    }
  }

  return (
    <div className="flex h-screen bg-background overflow-hidden selection:bg-primary selection:text-primary-foreground">
      <div className="w-1/2 flex flex-col border-r border-border/50 glass z-10 shadow-2xl relative">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-background/5 pointer-events-none" />
        <div className="p-6 border-b border-border/50 flex items-center gap-4 relative z-10 bg-background/40 backdrop-blur-md">
          <button onClick={() => navigate('/')} className="hover:bg-primary/20 hover:text-primary p-2 rounded-xl transition-colors">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="font-extrabold text-lg truncate bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
            {file?.filename || "Loading..."}
          </h1>
        </div>

        <div className="flex-1 overflow-y-auto p-8 space-y-8 relative z-10">
          {file?.file_type === 'video' || file?.file_type === 'audio' ? (
            <div className="rounded-3xl overflow-hidden bg-black/90 aspect-video relative group shadow-[0_8px_30px_rgb(0,0,0,0.5)] border border-border/30">
              <ReactPlayer
                ref={playerRef}
                url={`/uploads/${file.file_type}s/${file.filename}`}
                controls
                width="100%"
                height="100%"
              />
            </div>
          ) : null}

          <div className="space-y-6">
            <div className="flex items-center gap-3 text-primary font-bold text-lg">
              <div className="p-2 bg-primary/20 rounded-lg">
                <Sparkles className="h-5 w-5" />
              </div>
              <span>AI Transcript</span>
            </div>
            <div className="space-y-3">
              {transcriptData.transcript.length > 0 ? transcriptData.transcript.map((segment: any, idx: number) => (
                <div 
                  key={idx}
                  onClick={() => seekTo(segment.start)}
                  className="p-4 rounded-2xl glass-card cursor-pointer group"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-primary mb-2">
                    <Clock className="h-3 w-3" />
                    <span>{segment.start?.toFixed(2)}s</span>
                  </div>
                  <p className="text-sm font-medium leading-relaxed group-hover:text-foreground transition-colors text-muted-foreground">{segment.text}</p>
                </div>
              )) : (
                <div className="p-8 text-center rounded-3xl border border-dashed border-border/50 bg-muted/20">
                  <p className="text-muted-foreground font-medium">No transcript available.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col relative">
        <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/5 via-transparent to-primary/5 pointer-events-none" />
        <div className="flex-1 overflow-y-auto p-8 space-y-6 relative z-10 scroll-smooth">
          {chatHistory.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-6 max-w-md mx-auto">
              <div className="p-6 rounded-3xl bg-gradient-to-br from-primary/20 to-purple-500/20 shadow-inner">
                <Sparkles className="h-16 w-16 text-primary drop-shadow-[0_0_15px_rgba(var(--primary),0.5)]" />
              </div>
              <div>
                <h2 className="text-3xl font-extrabold mb-3">Ask anything</h2>
                <p className="text-muted-foreground font-medium">I've analyzed this file. You can ask for summaries, extract key points, or find specific details.</p>
              </div>
            </div>
          )}
          {chatHistory.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] p-5 rounded-3xl shadow-md text-sm md:text-base leading-relaxed ${
                msg.role === 'user' 
                  ? 'bg-gradient-to-br from-primary to-primary/80 text-primary-foreground rounded-tr-sm border border-primary/50' 
                  : 'glass-card rounded-tl-sm text-foreground'
              }`}>
                {msg.content}
              </div>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        <div className="p-6 relative z-10">
          <div className="relative flex gap-3 glass p-2 rounded-2xl">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask a question about this file..."
              className="flex-1 bg-transparent border-none px-6 py-4 focus:ring-0 outline-none font-medium placeholder:text-muted-foreground"
            />
            <button 
              onClick={handleSend}
              disabled={isStreaming || !question.trim()}
              className="bg-primary text-primary-foreground p-4 rounded-xl shadow-[0_0_20px_rgba(var(--primary),0.3)] hover:scale-105 disabled:opacity-50 disabled:hover:scale-100 transition-all"
            >
              <Send className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default FileDetails
