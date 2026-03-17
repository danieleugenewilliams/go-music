import { useState, useEffect } from 'react'
import type { Settings as SettingsType, AudioDevice } from '../types'

export default function Settings() {
  const [settings, setSettings] = useState<SettingsType | null>(null)
  const [devices, setDevices] = useState<AudioDevice[]>([])
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    window.api.invoke('settings.get').then((result) => {
      setSettings(result as SettingsType)
    })
    window.api.invoke('devices.list').then((result) => {
      setDevices(result as AudioDevice[])
    })
  }, [])

  const handleSave = async () => {
    if (!settings) return
    try {
      const result = await window.api.invoke('settings.update', settings)
      setSettings(result as SettingsType)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (err) {
      console.error('Failed to save settings:', err)
    }
  }

  if (!settings) {
    return <div className="text-gray-400">Loading...</div>
  }

  return (
    <div className="max-w-lg">
      <h1 className="text-xl font-semibold text-gray-100 mb-6">Settings</h1>

      {/* Audio Settings */}
      <section className="mb-8">
        <h2 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-3">Audio</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-300 mb-1">Input Device</label>
            <select
              value={settings.audio.device}
              onChange={(e) => setSettings({ ...settings, audio: { ...settings.audio, device: e.target.value } })}
              className="w-full px-3 py-2 bg-dark-bg border border-dark-border rounded-lg text-gray-100 text-sm focus:outline-none focus:border-accent-blue"
            >
              {devices.map((d) => (
                <option key={d.index} value={d.name}>{d.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1">Sample Rate</label>
              <select
                value={settings.audio.sample_rate}
                onChange={(e) => setSettings({ ...settings, audio: { ...settings.audio, sample_rate: Number(e.target.value) } })}
                className="w-full px-3 py-2 bg-dark-bg border border-dark-border rounded-lg text-gray-100 text-sm focus:outline-none focus:border-accent-blue"
              >
                <option value={44100}>44100 Hz</option>
                <option value={48000}>48000 Hz</option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-1">Channels</label>
              <select
                value={settings.audio.channels}
                onChange={(e) => setSettings({ ...settings, audio: { ...settings.audio, channels: Number(e.target.value) } })}
                className="w-full px-3 py-2 bg-dark-bg border border-dark-border rounded-lg text-gray-100 text-sm focus:outline-none focus:border-accent-blue"
              >
                <option value={1}>Mono</option>
                <option value={2}>Stereo</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-1">AAC Bitrate</label>
            <select
              value={settings.audio.bitrate}
              onChange={(e) => setSettings({ ...settings, audio: { ...settings.audio, bitrate: e.target.value } })}
              className="w-full px-3 py-2 bg-dark-bg border border-dark-border rounded-lg text-gray-100 text-sm focus:outline-none focus:border-accent-blue"
            >
              <option value="128k">128 kbps</option>
              <option value="192k">192 kbps</option>
              <option value="256k">256 kbps</option>
              <option value="320k">320 kbps</option>
            </select>
          </div>
        </div>
      </section>

      {/* File Settings */}
      <section className="mb-8">
        <h2 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-3">File</h2>
        <div>
          <label className="block text-sm text-gray-300 mb-1">Default Save Location</label>
          <input
            type="text"
            value={settings.file.default_location}
            onChange={(e) => setSettings({ ...settings, file: { ...settings.file, default_location: e.target.value } })}
            className="w-full px-3 py-2 bg-dark-bg border border-dark-border rounded-lg text-gray-100 text-sm focus:outline-none focus:border-accent-blue"
          />
        </div>
      </section>

      {/* Save Button */}
      <button
        onClick={handleSave}
        className="px-4 py-2 text-sm bg-accent-blue hover:bg-blue-600 text-white rounded-lg transition-colors"
      >
        {saved ? 'Saved!' : 'Save Settings'}
      </button>
    </div>
  )
}
