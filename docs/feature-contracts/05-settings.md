# Feature Contract: Settings

## Overview
User-configurable settings for audio capture, file output, and application behavior.

## Requirements

### Audio Settings
- **Input device**: dropdown of available audio devices (default: BlackHole 2ch)
- **Sample rate**: 44100 / 48000 Hz
- **Channels**: Mono (1) / Stereo (2)
- **AAC bitrate**: 128k / 192k / 256k / 320k

### File Settings
- **Default save location**: directory picker (default: `~/Music/go-music/`)
- **Default file name pattern**: configurable template
- **Output format**: MP4/AAC (read-only for now, future: MP3)

### Application Settings
- **Launch at login**: toggle (macOS login item)
- **Show in menu bar**: toggle (always on by default)

### Storage
- Settings stored in a JSON config file at `~/.go-music/config.json`
- Go backend reads/writes config file directly
- Electron communicates settings changes to Go via IPC

## IPC Messages
- `settings.get` → returns all current settings
- `settings.update` → update settings (partial update supported), returns updated settings
- `devices.list` → list available audio devices (shared with setup)

## Data Model
```go
type Settings struct {
    Audio AudioSettings `json:"audio"`
    File  FileSettings  `json:"file"`
    App   AppSettings   `json:"app"`
}

type AudioSettings struct {
    Device     string `json:"device"`
    SampleRate int    `json:"sample_rate"`
    Channels   int    `json:"channels"`
    Bitrate    string `json:"bitrate"`
}

type FileSettings struct {
    DefaultLocation    string `json:"default_location"`
    FileNamePattern    string `json:"file_name_pattern"`
    OutputFormat       string `json:"output_format"`
}

type AppSettings struct {
    LaunchAtLogin  bool `json:"launch_at_login"`
    ShowInMenuBar  bool `json:"show_in_menu_bar"`
}
```

## Acceptance Criteria
- [ ] All settings editable from Settings page
- [ ] Settings persisted to disk and survive app restart
- [ ] Audio device dropdown populated from system devices
- [ ] Changed settings take effect on next recording

## Future Considerations
- Per-recording quality overrides
- Export/import settings
- Reset to defaults
- Output format selection (MP3, WAV, FLAC)
