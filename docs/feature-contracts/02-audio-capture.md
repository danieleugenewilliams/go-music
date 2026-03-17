# Feature Contract: Audio Capture

## Overview
Core recording engine that captures system audio via ffmpeg using the BlackHole virtual audio device and encodes to MP4 (AAC).

## Requirements

### Recording Lifecycle
- Single recording at a time (no concurrent recordings)
- States: `idle` → `recording` → `stopping` → `idle`
- Start recording: begin ffmpeg capture from selected audio device
- Stop recording: gracefully terminate ffmpeg, finalize MP4 file
- Track recording duration with elapsed time

### ffmpeg Integration
- Capture audio via AVFoundation input (`-f avfoundation`)
- Record from BlackHole 2ch device (or user-selected device)
- Encode to AAC in MP4 container (`-c:a aac`)
- Write to temporary file during recording, move to final location on save
- Graceful stop via sending `q` to ffmpeg stdin (clean file termination)

### Recording Parameters
- Sample rate: 44100 Hz (default, configurable)
- Channels: 2 (stereo, default, configurable)
- AAC bitrate: 192k (default, configurable)
- Output format: `.m4a` (MP4/AAC container)

### Status Events
- While recording, Go pushes `recording.status` events over stdout at regular intervals (e.g., every 500ms)
- Events include elapsed time and current state
- Electron forwards these events to the renderer for real-time UI updates

### Error Handling
- Detect if selected audio device is unavailable
- Detect ffmpeg process crashes during recording
- Handle disk full scenarios
- Report errors to frontend via IPC response or error event

## IPC Messages
- `recording.start` → begin recording (optional params: device override) — returns initial status
- `recording.stop` → stop recording — returns final status with temp file info
- `recording.status` → get current state on demand (request/reply)
- `recording.status` → pushed as event during active recording (event/push)

## Data Model
```go
type RecordingStatus struct {
    State       string    `json:"state"`       // idle, recording, stopping
    StartedAt   *time.Time `json:"started_at"`
    ElapsedSecs float64   `json:"elapsed_secs"`
    Device      string    `json:"device"`
    OutputFile  string    `json:"output_file"`  // only after stop
    Error       string    `json:"error,omitempty"`
}
```

## Acceptance Criteria
- [ ] Can start and stop a recording via IPC
- [ ] ffmpeg captures audio from BlackHole device
- [ ] Output file is valid MP4/AAC playable in QuickTime/VLC
- [ ] Recording status reflects correct state and elapsed time
- [ ] Status events are pushed to the UI during recording
- [ ] Errors are reported when device is unavailable

## Future Considerations
- MP3 output format option (via libmp3lame)
- Audio level metering (peak/RMS) during recording
- Pause/resume support
- Automatic file splitting for long recordings
- Post-recording trimming and editing
