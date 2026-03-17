# Feature Contract: UI — Main Window

## Overview
Primary application window built with Electron + React, providing recording controls, status display, recording history, and settings.

## Requirements

### Layout
- Sidebar navigation with sections:
  - **Record** — main recording controls and status
  - **Library** — recording history list
  - **Settings** — app configuration
- Dark theme (consistent with macOS aesthetic)

### Record Page
- Large record/stop button (visual state change between idle/recording)
- Recording timer showing elapsed time (HH:MM:SS)
- Current audio device indicator
- Recording status indicator (idle, recording, stopping)
- Audio source name display
- When recording stops, transition to save dialog (see File Management contract)

### Library Page
- List of saved recordings with:
  - File name
  - Duration
  - Date recorded
  - File size
- Click to reveal in Finder or play
- Delete option with confirmation

### Settings Page
- See Settings feature contract (05)

### Window Behavior
- Default size: 900x600, minimum 700x500
- Closing the window quits the application entirely
- Standard macOS window controls (traffic lights)

## Tech Stack
- Electron 28+ (main process manages Go backend lifecycle and IPC bridge)
- React 18 + React Router (HashRouter)
- Vite for bundling
- Tailwind CSS for styling
- TypeScript throughout
- Preload bridge exposes `window.api.invoke()` and `window.api.on()` for IPC with Go backend

## Acceptance Criteria
- [ ] Three-page layout with sidebar navigation
- [ ] Record page shows real-time status and timer (via pushed events from Go)
- [ ] Library page lists saved recordings
- [ ] Closing window stops recording (if active) and quits app
- [ ] Responsive layout within minimum window size

## Future Considerations
- Audio waveform visualization during recording
- Drag-and-drop recordings to other apps
- Keyboard shortcuts for start/stop
- Light theme option
