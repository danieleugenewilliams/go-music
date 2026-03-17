# Feature Contract: Setup & Onboarding

## Overview
First-launch experience that detects system dependencies (BlackHole) and guides the user through configuring macOS audio routing for system audio capture.

## Requirements

### BlackHole Detection
- On app launch, check if BlackHole virtual audio device is available
- If not detected, show onboarding screen with:
  - Explanation of why BlackHole is needed
  - Button/link to install via `brew install blackhole-2ch`
  - Manual download link to BlackHole GitHub releases
  - "Re-check" button to re-scan after installation

### Multi-Output Device Setup Guide
- After BlackHole is detected, guide user to create a macOS Multi-Output Device:
  1. Open Audio MIDI Setup
  2. Create Multi-Output Device combining speakers + BlackHole
  3. Set Multi-Output Device as system output
- Provide step-by-step instructions with screenshots/illustrations
- Offer a "Verify Setup" action that tests recording from BlackHole briefly

### Audio Device Selection
- Allow user to select which audio input device to record from
- Default to BlackHole 2ch if detected
- Persist selection in settings

## IPC Messages
- `setup.status` → returns dependency/setup state (BlackHole detected, setup complete, etc.)
- `setup.checkBlackhole` → re-scan for BlackHole device, returns updated status
- `devices.list` → list available audio input devices

## Acceptance Criteria
- [ ] App detects BlackHole presence on launch
- [ ] Onboarding screen shown when BlackHole is missing
- [ ] User can select audio input device
- [ ] Setup state persisted so onboarding is not shown again once complete

## Future Considerations
- Auto-create Multi-Output Device programmatically via CoreAudio APIs
- Support for BlackHole 16ch (multi-channel recording)
