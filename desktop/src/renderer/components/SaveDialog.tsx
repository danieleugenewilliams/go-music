import { useState, useEffect } from 'react'
import type { Settings } from '../types'

interface SaveDialogProps {
  onSave: (fileName: string, location: string) => void
  onDiscard: () => void
}

function defaultFileName(): string {
  const now = new Date()
  const date = now.toISOString().slice(0, 10)
  const time = now.toTimeString().slice(0, 8).replace(/:/g, '')
  return `recording-${date}-${time}`
}

export default function SaveDialog({ onSave, onDiscard }: SaveDialogProps) {
  const [fileName, setFileName] = useState(defaultFileName())
  const [location, setLocation] = useState('')

  useEffect(() => {
    window.api.invoke('settings.get').then((result) => {
      const settings = result as Settings
      setLocation(settings.file.default_location)
    })
  }, [])

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-dark-card border border-dark-border rounded-xl p-6 w-[480px] shadow-2xl">
        <h2 className="text-lg font-semibold text-gray-100 mb-4">Save Recording</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">File Name</label>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              className="w-full px-3 py-2 bg-dark-bg border border-dark-border rounded-lg text-gray-100 text-sm focus:outline-none focus:border-accent-blue"
              autoFocus
            />
            <div className="text-xs text-gray-500 mt-1">{fileName}.m4a</div>
          </div>

          <div>
            <label className="block text-sm text-gray-400 mb-1">Save Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3 py-2 bg-dark-bg border border-dark-border rounded-lg text-gray-100 text-sm focus:outline-none focus:border-accent-blue"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-6">
          <button
            onClick={onDiscard}
            className="px-4 py-2 text-sm text-gray-400 hover:text-gray-100 transition-colors"
          >
            Discard
          </button>
          <button
            onClick={() => onSave(fileName, location)}
            className="px-4 py-2 text-sm bg-accent-blue hover:bg-blue-600 text-white rounded-lg transition-colors"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
}
