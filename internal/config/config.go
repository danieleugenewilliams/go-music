package config

import (
	"encoding/json"
	"os"
	"path/filepath"
)

const configDir = ".go-music"
const configFile = "config.json"

// Config holds the application configuration state.
type Config struct {
	Audio         AudioSettings `json:"audio"`
	File          FileSettings  `json:"file"`
	App           AppSettings   `json:"app"`
	SetupComplete bool          `json:"setup_complete"`
	path          string
}

// Settings is the subset of config exposed to the frontend.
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
	DefaultLocation string `json:"default_location"`
	FileNamePattern string `json:"file_name_pattern"`
	OutputFormat    string `json:"output_format"`
}

type AppSettings struct {
	LaunchAtLogin bool `json:"launch_at_login"`
	ShowInMenuBar bool `json:"show_in_menu_bar"`
}

// Load reads the config from disk, or creates a default one.
func Load() (*Config, error) {
	home, err := os.UserHomeDir()
	if err != nil {
		return nil, err
	}

	dir := filepath.Join(home, configDir)
	if err := os.MkdirAll(dir, 0755); err != nil {
		return nil, err
	}

	cfgPath := filepath.Join(dir, configFile)

	cfg := &Config{
		Audio: AudioSettings{
			Device:     "BlackHole 2ch",
			SampleRate: 44100,
			Channels:   2,
			Bitrate:    "192k",
		},
		File: FileSettings{
			DefaultLocation: filepath.Join(home, "Music", "go-music"),
			FileNamePattern: "recording-{date}-{time}",
			OutputFormat:    "m4a",
		},
		App: AppSettings{
			LaunchAtLogin: false,
			ShowInMenuBar: true,
		},
		path: cfgPath,
	}

	data, err := os.ReadFile(cfgPath)
	if err != nil {
		if os.IsNotExist(err) {
			return cfg, cfg.save()
		}
		return nil, err
	}

	if err := json.Unmarshal(data, cfg); err != nil {
		return nil, err
	}
	cfg.path = cfgPath
	return cfg, nil
}

// Settings returns the frontend-visible settings.
func (c *Config) Settings() Settings {
	return Settings{
		Audio: c.Audio,
		File:  c.File,
		App:   c.App,
	}
}

// Update merges new settings and persists to disk.
func (c *Config) Update(s Settings) error {
	if s.Audio.Device != "" {
		c.Audio.Device = s.Audio.Device
	}
	if s.Audio.SampleRate != 0 {
		c.Audio.SampleRate = s.Audio.SampleRate
	}
	if s.Audio.Channels != 0 {
		c.Audio.Channels = s.Audio.Channels
	}
	if s.Audio.Bitrate != "" {
		c.Audio.Bitrate = s.Audio.Bitrate
	}
	if s.File.DefaultLocation != "" {
		c.File.DefaultLocation = s.File.DefaultLocation
	}
	if s.File.FileNamePattern != "" {
		c.File.FileNamePattern = s.File.FileNamePattern
	}
	if s.File.OutputFormat != "" {
		c.File.OutputFormat = s.File.OutputFormat
	}
	c.App = s.App
	return c.save()
}

// MarkSetupComplete marks the initial setup as done.
func (c *Config) MarkSetupComplete() error {
	c.SetupComplete = true
	return c.save()
}

func (c *Config) save() error {
	data, err := json.MarshalIndent(c, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(c.path, data, 0644)
}
