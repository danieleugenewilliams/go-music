# Feature Contract: File Management

## Overview
Save dialog and file organization for completed recordings. Users can name recordings and choose save locations.

## Requirements

### Save Dialog
- After stopping a recording, present a save dialog with:
  - File name input (pre-populated with timestamp-based default, e.g., `recording-2026-03-17-143022`)
  - Save location picker (defaults to `~/Music/go-music/`)
  - Format display (MP4/AAC — read-only for now)
  - File size display
  - Playback preview (play the recording before saving)
- "Save" commits the file to the chosen location
- "Discard" deletes the temporary recording

### Default Save Location
- Default: `~/Music/go-music/`
- Create directory on first use if it doesn't exist
- Configurable in settings

### File Naming
- Default pattern: `recording-YYYY-MM-DD-HHmmss`
- User can override with any valid filename
- Prevent overwriting existing files (append suffix or warn)

### Recording History
- Maintain a list of saved recordings with metadata:
  - File name and path
  - Duration
  - File size
  - Date recorded
  - Audio device used

## IPC Messages
- `recording.save` → save with name and location, returns saved recording metadata
- `recording.discard` → delete temporary file, returns confirmation
- `recordings.list` → list saved recordings with metadata
- `recordings.delete` → delete a saved recording by ID

## Data Model
```go
type SaveRequest struct {
    FileName string `json:"file_name"`
    Location string `json:"location"`
}

type Recording struct {
    ID        string    `json:"id"`
    FileName  string    `json:"file_name"`
    FilePath  string    `json:"file_path"`
    Duration  float64   `json:"duration_secs"`
    FileSize  int64     `json:"file_size_bytes"`
    CreatedAt time.Time `json:"created_at"`
    Device    string    `json:"device"`
}
```

## Acceptance Criteria
- [ ] Save dialog appears after stopping a recording
- [ ] User can name the file and choose save location
- [ ] Default save location is ~/Music/go-music/
- [ ] Files are not silently overwritten
- [ ] Recording history lists all saved recordings
- [ ] Discard removes the temporary file

## Future Considerations
- Batch export/rename
- Tagging and categorization
- Search/filter recording history
- Integration with Finder (reveal in Finder)
