import { useState, useEffect, useCallback } from 'react'
import type { RecordingStatus } from '../types'

const initialStatus: RecordingStatus = {
  state: 'idle',
  elapsed_secs: 0,
  device: ''
}

export function useRecording() {
  const [status, setStatus] = useState<RecordingStatus>(initialStatus)

  useEffect(() => {
    // Listen for recording status events from Go
    const cleanup = window.api.on('recording.status', (data) => {
      setStatus(data as RecordingStatus)
    })

    // Get initial status
    window.api.invoke('recording.status').then((result) => {
      setStatus(result as RecordingStatus)
    })

    return cleanup
  }, [])

  const start = useCallback(async (device?: string) => {
    const result = await window.api.invoke('recording.start', device ? { device } : undefined)
    setStatus(result as RecordingStatus)
    return result as RecordingStatus
  }, [])

  const stop = useCallback(async () => {
    const result = await window.api.invoke('recording.stop')
    setStatus(result as RecordingStatus)
    return result as RecordingStatus
  }, [])

  const save = useCallback(async (fileName: string, location: string) => {
    return window.api.invoke('recording.save', { file_name: fileName, location })
  }, [])

  const discard = useCallback(async () => {
    return window.api.invoke('recording.discard')
  }, [])

  return { status, start, stop, save, discard }
}
