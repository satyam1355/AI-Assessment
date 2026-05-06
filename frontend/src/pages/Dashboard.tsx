import React from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { FileUp, FileText, Video, Music, Loader2, Search, Image as ImageIcon } from 'lucide-react'
import { useDropzone } from 'react-dropzone'
import api from '../services/api'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'

interface FileItem {
  id: string;
  filename: string;
  file_type: string;
  size: number;
  status: string;
  created_at: string;
}

const Dashboard = () => {
  const queryClient = useQueryClient()
  
  const { data: files, isLoading } = useQuery<FileItem[]>({
    queryKey: ['files'],
    queryFn: () => api.get('/upload/').then(res => res.data)
  })

  const uploadMutation = useMutation({
    mutationFn: (formData: FormData) => api.post('/upload/', formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['files'] })
    }
  })

  const onDrop = (acceptedFiles: File[]) => {
    const formData = new FormData()
    formData.append('file', acceptedFiles[0])
    uploadMutation.mutate(formData)
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop, multiple: false })

  return (
    <div className="min-h-screen p-8 text-foreground">
      <div className="max-w-6xl mx-auto space-y-12">
        <motion.header 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-center gap-6 glass p-6 rounded-2xl"
        >
          <div>
            <h1 className="text-4xl font-extrabold bg-gradient-to-r from-primary to-purple-500 bg-clip-text text-transparent mb-1">
              Antigravity Library
            </h1>
            <p className="text-muted-foreground font-medium">Index, query, and chat with your multimedia</p>
          </div>
          <div className="flex gap-4 items-center w-full md:w-auto">
            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input 
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-border bg-background/50 focus:bg-background focus:ring-2 focus:ring-primary outline-none transition-all shadow-inner"
                placeholder="Search files..."
              />
            </div>
          </div>
        </motion.header>

        {/* Upload Zone */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          {...getRootProps()} 
          className={`border-2 border-dashed rounded-3xl p-16 text-center transition-all cursor-pointer shadow-lg relative overflow-hidden group ${
            isDragActive ? 'border-primary bg-primary/10 scale-[1.02]' : 'border-border glass-card hover:border-primary/50'
          }`}
        >
          <input {...getInputProps()} />
          <div className="absolute inset-0 bg-gradient-to-b from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
          <div className="flex flex-col items-center gap-6 relative z-10">
            <motion.div 
              whileHover={{ scale: 1.1, rotate: 5 }}
              className="p-5 rounded-2xl bg-gradient-to-br from-primary/20 to-purple-500/20 shadow-inner"
            >
              {uploadMutation.isPending ? (
                <Loader2 className="h-10 w-10 text-primary animate-spin" />
              ) : (
                <FileUp className="h-10 w-10 text-primary" />
              )}
            </motion.div>
            <div>
              <p className="text-2xl font-bold mb-2 bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                Drag & Drop Files
              </p>
              <p className="text-muted-foreground font-medium">Upload PDF, MP3, MP4, or Images (Max 100MB)</p>
            </div>
          </div>
        </motion.div>

        {/* File Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="h-48 rounded-3xl bg-muted/50 animate-pulse border border-border/50" />
            ))}
          </div>
        ) : (
          <motion.div 
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            initial="hidden"
            animate="show"
            variants={{
              hidden: { opacity: 0 },
              show: { opacity: 1, transition: { staggerChildren: 0.1 } }
            }}
          >
            <AnimatePresence>
              {files?.map(file => (
                <motion.div 
                  key={file.id}
                  variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}
                  whileHover={{ y: -5, scale: 1.02 }}
                >
                  <Link 
                    to={`/file/${file.id}`} 
                    className="block p-6 rounded-3xl glass-card relative overflow-hidden group h-full"
                  >
                    <div className="absolute top-0 right-0 p-8 bg-gradient-to-bl from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    
                    <div className="flex justify-between items-start mb-6 relative z-10">
                      <div className="p-4 rounded-2xl bg-gradient-to-br from-secondary to-secondary/50 shadow-sm border border-border/50">
                        {file.file_type === 'document' && <FileText className="h-7 w-7 text-blue-500" />}
                        {file.file_type === 'video' && <Video className="h-7 w-7 text-purple-500" />}
                        {file.file_type === 'audio' && <Music className="h-7 w-7 text-green-500" />}
                        {file.file_type === 'image' && <ImageIcon className="h-7 w-7 text-orange-500" />}
                      </div>
                      <span className={`text-xs px-3 py-1.5 rounded-full font-bold shadow-sm backdrop-blur-md ${
                        file.status === 'completed' ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                        file.status === 'processing' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30 animate-pulse' :
                        'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                      }`}>
                        {file.status.toUpperCase()}
                      </span>
                    </div>
                    
                    <div className="relative z-10">
                      <h3 className="font-bold text-lg truncate mb-2 group-hover:text-primary transition-colors">{file.filename}</h3>
                      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                        <span>{new Date(file.created_at).toLocaleDateString()}</span>
                        <span>•</span>
                        <span>{(file.size / (1024 * 1024)).toFixed(1)} MB</span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>
    </div>
  )
}

export default Dashboard
