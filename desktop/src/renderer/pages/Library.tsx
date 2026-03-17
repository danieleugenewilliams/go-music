import { useState, useEffect } from 'react'
import type { SavedRecording } from '../types'

function formatDuration(secs: number): string {
  const m = Math.floor(secs / 60)
  const s = Math.floor(secs % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export default function Library() {
  const [recordings, setRecordings] = useState<SavedRecording[]>([])
  const [loading, setLoading] = useState(true)

  const loadRecordings = async () => {
    try {
      const result = await window.api.invoke('recordings.list')
      setRecordings(result as SavedRecording[])
    } catch (err) {
      console.error('Failed to load recordings:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRecordings()
  }, [])

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this recording?')) return
    try {
      await window.api.invoke('recordings.delete', { id })
      loadRecordings()
    } catch (err) {
      console.error('Failed to delete recording:', err)
    }
  }

  if (loading) {
    return <div className="text-gray-400">Loading...</div>
  }

  if (recordings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-gray-500">
        <svg className="w-12 h-12 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
        <p>No recordings yet</p>
        <p className="text-sm mt-1">Start recording to see them here</p>
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-xl font-semibold text-gray-100 mb-4">Library</h1>

      <div className="space-y-2">
        {recordings.map((rec) => (
          <div
            key={rec.id}
            className="flex items-center justify-between px-4 py-3 bg-dark-card border border-dark-border rounded-lg hover:bg-dark-hover transition-colors"
          >
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-100 truncate">
                {rec.file_name}
              </div>
              <div className="text-xs text-gray-500 mt-0.5">
                {formatDate(rec.created_at)} &middot; {formatDuration(rec.duration_secs)} &middot; {formatSize(rec.file_size_bytes)}
              </div>
            </div>

            <button
              onClick={() => handleDelete(rec.id)}
              className="ml-4 p-1.5 text-gray-500 hover:text-red-400 transition-colors"
              title="Delete"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
