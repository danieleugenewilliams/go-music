# Feature Contract: Menu Bar Tray

## Overview
macOS menu bar (tray) icon providing quick access to recording controls without opening the main window.

## Requirements

### Tray Icon
- Display icon in macOS menu bar
- Icon changes state to reflect recording status:
  - Idle: standard icon
  - Recording: red/active icon (or pulsing indicator)

### Tray Menu
- Click on tray icon shows dropdown menu:
  - **Status line**: "Idle" or "Recording (MM:SS)"
  - **Start Recording** / **Stop Recording** (context-dependent)
  - **Open Window** — show/focus main window
  - **Quit** — stop recording if active, then quit

### Behavior
- Tray icon is always visible when app is running
- Closing the main window quits the entire application (tray included)
- All tray actions communicate with Go backend via the same stdin/stdout IPC channel used by the renderer

## Implementation Notes
- Use Electron's `Tray` and `Menu` APIs
- Update tray menu dynamically based on recording state
- Listen for `recording.status` events pushed by Go over stdout to update tray state
- Tray actions (start/stop) send IPC messages to Go via the same bridge as the renderer

## Acceptance Criteria
- [ ] Tray icon appears in menu bar on app launch
- [ ] Icon reflects current recording state
- [ ] Can start/stop recording from tray menu
- [ ] "Open Window" brings main window to front
- [ ] "Quit" cleanly stops recording and exits

## Future Considerations
- Native macOS menu bar extra with SwiftUI (for richer UI)
- Audio level meter in tray dropdown
- Recent recordings submenu
- Global hotkey to toggle recording
