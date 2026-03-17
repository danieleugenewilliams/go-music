// Window API exposed by preload
export interface GoAPI {
  invoke: (method: string, params?: unknown) => Promise<unknown>
  on: (event: string, callback: (data: unknown) => void) => () => void
  platform: string
}

declare global {
  interface Window {
    api: GoAPI
  }
}

// Recording types
export interface RecordingStatus {
  state: 'idle' | 'recording' | 'stopping'
  started_at?: string
  elapsed_secs: number
  device: string
  output_file?: string
  error?: string
}

export interface SavedRecording {
  id: string
  file_name: string
  file_path: string
  duration_secs: number
  file_size_bytes: number
  created_at: string
  device: string
}

// Settings types
export interface Settings {
  audio: AudioSettings
  file: FileSettings
  app: AppSettings
}

export interface AudioSettings {
  device: string
  sample_rate: number
  channels: number
  bitrate: string
}

export interface FileSettings {
  default_location: string
  file_name_pattern: string
  output_format: string
}

export interface AppSettings {
  launch_at_login: boolean
  show_in_menu_bar: boolean
}

// Device types
export interface AudioDevice {
  index: number
  name: string
}

// Setup types
export interface SetupStatus {
  blackhole_detected: boolean
  setup_complete: boolean
}
