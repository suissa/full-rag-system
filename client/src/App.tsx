import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Upload, Send, FileText, Database, Network } from 'lucide-react'
import axios from 'axios'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

function App() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFile(e.target.files[0])
    }
  }

  const handleUpload = async () => {
    if (!file) return

    setUploading(true)
    const formData = new FormData()
    formData.append('document', file)

    try {
      await axios.post('http://localhost:5000/api/ingest', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      })
      alert('File uploaded successfully!')
      setFile(null)
    } catch (error) {
      console.error('Upload failed:', error)
      alert('Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleSend = async () => {
    if (!input.trim()) return

    const userMessage: Message = { role: 'user', content: input }
    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const response = await axios.post('http://localhost:5000/api/chat', {
        query: input,
      })
      const assistantMessage: Message = { role: 'assistant', content: response.data.answer }
      setMessages((prev) => [...prev, assistantMessage])
    } catch (error) {
      console.error('Chat failed:', error)
      const errorMessage: Message = { role: 'assistant', content: 'Sorry, something went wrong.' }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-8">

        {/* Header */}
        <header className="flex flex-col items-center space-y-4 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">
            RAG System
          </h1>
          <p className="text-muted-foreground max-w-2xl">
            Powered by Milvus (Vector), Neo4j (Graph), and MongoDB (Document).
          </p>
          <div className="flex space-x-4 text-sm font-medium">
            <div className="flex items-center space-x-2">
              <Database className="h-4 w-4" />
              <span>MongoDB</span>
            </div>
            <div className="flex items-center space-x-2">
              <Network className="h-4 w-4" />
              <span>Neo4j</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="h-4 w-4 rounded-full bg-blue-500" />
              <span>Milvus</span>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

          {/* Sidebar / Upload */}
          <div className="md:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Ingestion</CardTitle>
                <CardDescription>Upload documents to the knowledge base.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid w-full max-w-sm items-center gap-1.5">
                  <Input id="document" type="file" onChange={handleFileChange} />
                </div>
                {file && (
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground bg-muted p-2 rounded">
                    <FileText className="h-4 w-4" />
                    <span className="truncate">{file.name}</span>
                  </div>
                )}
              </CardContent>
              <CardFooter>
                <Button
                  className="w-full"
                  onClick={handleUpload}
                  disabled={!file || uploading}
                >
                  {uploading ? 'Uploading...' : 'Ingest Document'}
                  {!uploading && <Upload className="ml-2 h-4 w-4" />}
                </Button>
              </CardFooter>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>System Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Backend</span>
                  <span className="text-green-500 font-bold">Online</span>
                </div>
                <div className="flex justify-between">
                  <span>Databases</span>
                  <span className="text-green-500 font-bold">Connected</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Chat Area */}
          <div className="md:col-span-2">
            <Card className="h-[600px] flex flex-col">
              <CardHeader>
                <CardTitle>Chat Assistant</CardTitle>
                <CardDescription>Ask questions based on your documents.</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto space-y-4">
                {messages.length === 0 && (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    No messages yet. Start asking questions!
                  </div>
                )}
                {messages.map((msg, index) => (
                  <div
                    key={index}
                    className={cn(
                      "flex w-max max-w-[80%] rounded-lg px-4 py-2",
                      msg.role === 'user'
                        ? "ml-auto bg-primary text-primary-foreground"
                        : "bg-muted"
                    )}
                  >
                    {msg.content}
                  </div>
                ))}
                {loading && (
                  <div className="bg-muted w-max rounded-lg px-4 py-2 animate-pulse">
                    Thinking...
                  </div>
                )}
              </CardContent>
              <CardFooter className="space-x-2">
                <Input
                  placeholder="Type your question..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  disabled={loading}
                />
                <Button onClick={handleSend} disabled={loading || !input.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </CardFooter>
            </Card>
          </div>

        </div>
      </div>
    </div>
  )
}

export default App
