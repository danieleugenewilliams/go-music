package devices

import (
	"os/exec"
	"strings"
)

// AudioDevice represents an available audio input device.
type AudioDevice struct {
	Index int    `json:"index"`
	Name  string `json:"name"`
}

// Service manages audio device enumeration.
type Service struct {
	devices []AudioDevice
}

// New creates a new device service and scans for devices.
func New() *Service {
	s := &Service{}
	s.Refresh()
	return s
}

// Refresh re-scans for available audio devices.
func (s *Service) Refresh() {
	s.devices = scanDevices()
}

// List returns all available audio input devices.
func (s *Service) List() []AudioDevice {
	return s.devices
}

// HasBlackhole checks if BlackHole 2ch is available.
func (s *Service) HasBlackhole() bool {
	for _, d := range s.devices {
		if strings.Contains(d.Name, "BlackHole") {
			return true
		}
	}
	return false
}

// scanDevices uses ffmpeg to list available AVFoundation audio devices.
func scanDevices() []AudioDevice {
	cmd := exec.Command("ffmpeg", "-f", "avfoundation", "-list_devices", "true", "-i", "")
	output, _ := cmd.CombinedOutput()

	var devices []AudioDevice
	lines := strings.Split(string(output), "\n")
	inAudio := false
	index := 0

	for _, line := range lines {
		if strings.Contains(line, "AVFoundation audio devices:") {
			inAudio = true
			continue
		}
		if !inAudio {
			continue
		}
		// Lines look like: [AVFoundation indev @ 0x...] [0] Device Name
		if strings.Contains(line, "] [") {
			start := strings.LastIndex(line, "] ")
			if start == -1 {
				continue
			}
			name := strings.TrimSpace(line[start+2:])
			if name == "" {
				continue
			}
			devices = append(devices, AudioDevice{
				Index: index,
				Name:  name,
			})
			index++
		}
	}

	return devices
}
