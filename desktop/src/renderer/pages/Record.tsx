import { useState } from 'react'
import { useRecording } from '../hooks/useRecording'
import SaveDialog from '../components/SaveDialog'

function formatTime(secs: number): string {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = Math.floor(secs % 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function Record() {
  const { status, start, stop, save, discard } = useRecording()
  const [showSave, setShowSave] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleToggle = async () => {
    setError(null)
    try {
      if (status.state === 'idle') {
        await start()
      } else if (status.state === 'recording') {
        await stop()
        setShowSave(true)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    }
  }

  const handleSave = async (fileName: string, location: string) => {
    try {
      await save(fileName, location)
      setShowSave(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save')
    }
  }

  const handleDiscard = async () => {
    await discard()
    setShowSave(false)
  }

  const isRecording = status.state === 'recording'

  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
      {/* Status */}
      <div className="text-sm text-gray-400 mb-2">
        {status.state === 'idle' && 'Ready to record'}
        {status.state === 'recording' && 'Recording...'}
        {status.state === 'stopping' && 'Stopping...'}
      </div>

      {/* Timer */}
      <div className="text-6xl font-mono text-gray-100 mb-8 tabular-nums">
        {formatTime(status.elapsed_secs)}
      </div>

      {/* Record/Stop Button */}
      <button
        onClick={handleToggle}
        disabled={status.state === 'stopping'}
        className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
          isRecording
            ? 'bg-accent-red hover:bg-red-600 animate-pulse'
            : 'bg-accent-red/80 hover:bg-accent-red'
        } disabled:opacity-50 disabled:cursor-not-allowed`}
      >
        {isRecording ? (
          <div className="w-8 h-8 bg-white rounded-sm" />
        ) : (
          <div className="w-8 h-8 bg-white rounded-full" />
        )}
      </button>

      {/* Device info */}
      {status.device && (
        <div className="mt-6 text-xs text-gray-500">
          Source: {status.device}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mt-4 px-4 py-2 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Save Dialog */}
      {showSave && (
        <SaveDialog
          onSave={handleSave}
          onDiscard={handleDiscard}
        />
      )}
    </div>
  )
}
