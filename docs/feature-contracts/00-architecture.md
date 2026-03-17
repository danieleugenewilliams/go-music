# Architecture Overview: go-music

## Summary
A macOS desktop application for recording system audio, built with a Go backend and Electron/React frontend, communicating via stdin/stdout JSON-RPC.

## System Architecture

```
┌──────────────────────────────────────────────────────┐
│                   Electron Shell                      │
│                                                       │
│  ┌───────────────────────┐                            │
│  │   Renderer (React)    │                            │
│  │   - Record page       │                            │
│  │   - Library page      │                            │
│  │   - Settings page     │                            │
│  └──────────┬────────────┘                            │
│             │ ipcRenderer.invoke()                     │
│             │ ipcRenderer.on() (events)                │
│             ▼                                          │
│  ┌────────────────────┐                               │
│  │   Main Process      │                              │
│  │   - Window mgmt     │                              │
│  │   - Tray            │                              │
│  │   - Go lifecycle    │                              │
│  │   - IPC bridge      │                              │
│  └──────────┬─────────┘                               │
└─────────────┼─────────────────────────────────────────┘
              │ stdin (JSON-RPC requests)
              │ stdout (JSON-RPC responses + events)
              ▼
┌─────────────────────────────────────────────┐
│            Go Backend (stdio)                │
│  ┌──────────┐ ┌──────────┐ ┌─────────────┐ │
│  │ Recording │ │ Settings │ │    Setup     │ │
│  │  Engine   │ │ Manager  │ │   Service   │ │
│  └─────┬────┘ └──────────┘ └─────────────┘ │
│        │                                     │
│        ▼                                     │
│  ┌──────────┐      ┌────────────────┐       │
│  │  ffmpeg   │      │  Config JSON   │       │
│  │ subprocess│      │ ~/.go-music/   │       │
│  └─────┬────┘      └────────────────┘       │
│        │                                     │
└────────┼─────────────────────────────────────┘
         │
         ▼
┌─────────────────┐
│ BlackHole 2ch   │
│ (virtual audio  │
│  loopback)      │
└─────────────────┘
```

## Communication Protocol

### JSON-RPC over stdin/stdout
The Go backend reads JSON-RPC requests from stdin and writes responses to stdout. No HTTP server or port management needed.

**Request format** (Electron → Go via stdin):
```json
{"id": 1, "method": "recording.start", "params": {"device": "BlackHole 2ch"}}
```

**Response format** (Go → Electron via stdout):
```json
{"id": 1, "result": {"state": "recording", "started_at": "..."}}
```

**Event format** (Go → Electron via stdout, unsolicited):
```json
{"event": "recording.status", "data": {"state": "recording", "elapsed_secs": 12.5}}
```

### IPC Bridge (Renderer ↔ Main Process)
- Renderer calls `window.api.invoke("method", params)` via preload bridge
- Electron main process forwards to Go stdin, awaits response from stdout
- Events from Go stdout are forwarded to renderer via `window.api.on("event", callback)`

## Component Responsibilities

### Electron Main Process
- Spawn Go binary as child process, manage its lifecycle
- Bridge IPC: forward renderer requests to Go stdin, route Go stdout responses back
- Forward Go events to renderer
- Create application window and menu bar tray
- Quit app = kill Go process (which kills ffmpeg)

### React Frontend
- UI for recording controls, library, settings, onboarding
- Communicates with Go backend via Electron IPC preload bridge
- No direct system access — all actions go through IPC

### Go Backend
- Reads JSON-RPC requests from stdin, writes responses to stdout
- Manages ffmpeg subprocess for audio capture
- Pushes events (recording status updates) to stdout
- Handles settings persistence (~/.go-music/config.json)
- Enumerates audio devices via ffmpeg
- Single recording at a time

### ffmpeg
- Audio capture from AVFoundation input device (BlackHole)
- Encodes to AAC in M4A container
- Controlled via stdin (`q` to stop gracefully)

### BlackHole
- Third-party virtual audio loopback driver
- Combined with macOS Multi-Output Device to mirror system audio
- Required dependency — app guides user through setup

## Tech Stack
| Layer     | Technology                        |
|-----------|-----------------------------------|
| Frontend  | Electron 28+, React 18, TypeScript, Vite, Tailwind CSS |
| Backend   | Go, encoding/json, bufio, os/exec (ffmpeg) |
| IPC       | stdin/stdout JSON-RPC (Go) ↔ Electron IPC (renderer) |
| Audio     | ffmpeg (AVFoundation), BlackHole 2ch |
| Config    | JSON file (~/.go-music/config.json) |
| Build     | Makefile (Go), Vite + electron-builder (desktop) |

## Directory Structure
```
go-music/
├── cmd/go-music/
│   └── main.go              # Go backend entry point (stdio loop)
├── internal/
│   ├── ipc/                  # JSON-RPC message handling
│   ├── recording/            # ffmpeg recording engine
│   ├── config/               # Settings management
│   └── devices/              # Audio device enumeration
├── desktop/
│   ├── src/
│   │   ├── main/             # Electron main process
│   │   │   ├── main.ts       # Window, tray, Go process mgmt
│   │   │   ├── preload.ts    # IPC bridge for renderer
│   │   │   └── go-bridge.ts  # stdin/stdout communication with Go
│   │   └── renderer/         # React app
│   │       ├── App.tsx
│   │       ├── pages/
│   │       ├── components/
│   │       └── hooks/        # useRecording, useSettings, etc.
│   ├── package.json
│   ├── vite.config.ts
│   └── tailwind.config.js
├── docs/
│   └── feature-contracts/
├── go.mod
├── go.sum
└── Makefile
```

## IPC Message Reference
| Method                | Direction      | Purpose                        |
|-----------------------|----------------|--------------------------------|
| `setup.status`        | request/reply  | Dependency/setup state         |
| `setup.checkBlackhole`| request/reply  | Re-scan for BlackHole          |
| `devices.list`        | request/reply  | List audio input devices       |
| `recording.start`     | request/reply  | Begin recording                |
| `recording.stop`      | request/reply  | Stop recording                 |
| `recording.status`    | request/reply  | Current recording state        |
| `recording.save`      | request/reply  | Save with name/location        |
| `recording.discard`   | request/reply  | Delete temp recording          |
| `recordings.list`     | request/reply  | List saved recordings          |
| `recordings.delete`   | request/reply  | Delete saved recording         |
| `settings.get`        | request/reply  | Get all settings               |
| `settings.update`     | request/reply  | Update settings                |
| `recording.status`    | event (push)   | Periodic status during recording |

## Key Design Decisions
1. **stdin/stdout JSON-RPC** — No HTTP server needed for a desktop-only app. Electron spawns Go binary and communicates via stdio. Simpler, no port conflicts, no networking overhead.
2. **ffmpeg for capture** — Battle-tested, handles AVFoundation and AAC encoding. No need for Go audio libraries.
3. **BlackHole dependency** — Required for system audio capture on macOS. App includes onboarding flow for setup.
4. **Single recording** — One recording at a time simplifies state management and resource usage.
5. **Close = quit** — No background recording. Closing the window stops everything.
6. **Event push model** — Go pushes recording status events over stdout so the UI can show real-time elapsed time without polling.
