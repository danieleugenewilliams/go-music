package recording

import (
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"github.com/google/uuid"

	"github.com/danielwilliams/go-music/internal/config"
)

// State represents the recording lifecycle state.
type State string

const (
	StateIdle      State = "idle"
	StateRecording State = "recording"
	StateStopping  State = "stopping"
)

// Status is the current recording state sent to the frontend.
type Status struct {
	State       State      `json:"state"`
	StartedAt   *time.Time `json:"started_at,omitempty"`
	ElapsedSecs float64    `json:"elapsed_secs"`
	Device      string     `json:"device"`
	OutputFile  string     `json:"output_file,omitempty"`
	Error       string     `json:"error,omitempty"`
}

// SavedRecording is a persisted recording entry.
type SavedRecording struct {
	ID        string    `json:"id"`
	FileName  string    `json:"file_name"`
	FilePath  string    `json:"file_path"`
	Duration  float64   `json:"duration_secs"`
	FileSize  int64     `json:"file_size_bytes"`
	CreatedAt time.Time `json:"created_at"`
	Device    string    `json:"device"`
}

// Recorder manages the ffmpeg recording process.
type Recorder struct {
	mu       sync.Mutex
	config   *config.Config
	state    State
	cmd      *exec.Cmd
	stdin    io.WriteCloser
	started  time.Time
	device   string
	tempFile string
	events   chan Status
	stopTick chan struct{}
}

// New creates a new Recorder.
func New(cfg *config.Config) *Recorder {
	return &Recorder{
		config: cfg,
		state:  StateIdle,
		events: make(chan Status, 100),
	}
}

// Events returns the channel for recording status events.
func (r *Recorder) Events() <-chan Status {
	return r.events
}

// Status returns the current recording status.
func (r *Recorder) Status() Status {
	r.mu.Lock()
	defer r.mu.Unlock()

	s := Status{
		State:  r.state,
		Device: r.device,
	}
	if r.state == StateRecording {
		t := r.started
		s.StartedAt = &t
		s.ElapsedSecs = time.Since(r.started).Seconds()
	}
	return s
}

// Start begins recording from the specified audio device.
func (r *Recorder) Start(device string) (Status, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	if r.state != StateIdle {
		return Status{}, fmt.Errorf("already recording")
	}

	// Create temp file
	tmpDir := os.TempDir()
	r.tempFile = filepath.Join(tmpDir, fmt.Sprintf("go-music-%s.m4a", uuid.New().String()[:8]))

	// Find the device index by name
	deviceIndex := fmt.Sprintf(":%s", device)

	// Build ffmpeg command
	r.cmd = exec.Command("ffmpeg",
		"-f", "avfoundation",
		"-i", deviceIndex,
		"-c:a", "aac",
		"-b:a", r.config.Audio.Bitrate,
		"-ar", fmt.Sprintf("%d", r.config.Audio.SampleRate),
		"-ac", fmt.Sprintf("%d", r.config.Audio.Channels),
		"-y",
		r.tempFile,
	)

	// We need stdin to send 'q' for graceful stop
	stdinPipe, err := r.cmd.StdinPipe()
	if err != nil {
		return Status{}, fmt.Errorf("failed to create stdin pipe: %w", err)
	}
	r.stdin = stdinPipe

	if err := r.cmd.Start(); err != nil {
		return Status{}, fmt.Errorf("failed to start ffmpeg: %w", err)
	}

	r.state = StateRecording
	r.device = device
	r.started = time.Now()

	// Start ticker for status events
	r.stopTick = make(chan struct{})
	go r.emitStatusEvents()

	// Wait for ffmpeg to finish in background
	go func() {
		r.cmd.Wait()
	}()

	status := Status{
		State:       StateRecording,
		StartedAt:   &r.started,
		ElapsedSecs: 0,
		Device:      device,
	}
	return status, nil
}

// Stop gracefully stops the current recording.
func (r *Recorder) Stop() (Status, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	if r.state != StateRecording {
		return Status{}, fmt.Errorf("not recording")
	}

	r.state = StateStopping

	// Stop the status ticker
	if r.stopTick != nil {
		close(r.stopTick)
	}

	// Send 'q' to ffmpeg stdin for graceful shutdown
	if r.cmd != nil && r.cmd.Process != nil {
		if r.stdin != nil {
			r.stdin.Write([]byte("q"))
			r.stdin.Close()
		} else {
			r.cmd.Process.Signal(os.Interrupt)
		}

		// Wait for process to finish (with timeout)
		done := make(chan error, 1)
		go func() { done <- r.cmd.Wait() }()

		select {
		case <-done:
		case <-time.After(5 * time.Second):
			r.cmd.Process.Kill()
		}
	}

	elapsed := time.Since(r.started).Seconds()
	r.state = StateIdle

	status := Status{
		State:       StateIdle,
		ElapsedSecs: elapsed,
		Device:      r.device,
		OutputFile:  r.tempFile,
	}
	return status, nil
}

// Save moves the temp recording to the final location.
func (r *Recorder) Save(fileName, location string) (SavedRecording, error) {
	r.mu.Lock()
	defer r.mu.Unlock()

	if r.tempFile == "" {
		return SavedRecording{}, fmt.Errorf("no recording to save")
	}

	// Ensure location directory exists
	if err := os.MkdirAll(location, 0755); err != nil {
		return SavedRecording{}, fmt.Errorf("failed to create directory: %w", err)
	}

	// Add extension if missing
	if !strings.HasSuffix(fileName, ".m4a") {
		fileName = fileName + ".m4a"
	}

	destPath := filepath.Join(location, fileName)

	// Check for existing file
	if _, err := os.Stat(destPath); err == nil {
		return SavedRecording{}, fmt.Errorf("file already exists: %s", destPath)
	}

	// Move temp file to destination
	if err := os.Rename(r.tempFile, destPath); err != nil {
		// Rename may fail across filesystems, fall back to copy
		if err := copyFile(r.tempFile, destPath); err != nil {
			return SavedRecording{}, fmt.Errorf("failed to save recording: %w", err)
		}
		os.Remove(r.tempFile)
	}

	info, _ := os.Stat(destPath)

	rec := SavedRecording{
		ID:        uuid.New().String(),
		FileName:  fileName,
		FilePath:  destPath,
		Duration:  time.Since(r.started).Seconds(),
		FileSize:  info.Size(),
		CreatedAt: time.Now(),
		Device:    r.device,
	}

	// Save to recordings index
	r.appendRecordingIndex(rec)

	r.tempFile = ""
	return rec, nil
}

// Discard removes the temp recording file.
func (r *Recorder) Discard() error {
	r.mu.Lock()
	defer r.mu.Unlock()

	if r.tempFile == "" {
		return fmt.Errorf("no recording to discard")
	}

	os.Remove(r.tempFile)
	r.tempFile = ""
	return nil
}

// ListRecordings returns all saved recordings.
func (r *Recorder) ListRecordings() ([]SavedRecording, error) {
	return r.loadRecordingIndex()
}

// DeleteRecording removes a saved recording by ID.
func (r *Recorder) DeleteRecording(id string) error {
	recordings, err := r.loadRecordingIndex()
	if err != nil {
		return err
	}

	var updated []SavedRecording
	var found bool
	for _, rec := range recordings {
		if rec.ID == id {
			os.Remove(rec.FilePath)
			found = true
			continue
		}
		updated = append(updated, rec)
	}

	if !found {
		return fmt.Errorf("recording not found: %s", id)
	}

	return r.saveRecordingIndex(updated)
}

// Shutdown cleans up resources.
func (r *Recorder) Shutdown() {
	r.mu.Lock()
	defer r.mu.Unlock()

	if r.state == StateRecording && r.cmd != nil && r.cmd.Process != nil {
		r.cmd.Process.Kill()
	}
	close(r.events)
}

func (r *Recorder) emitStatusEvents() {
	ticker := time.NewTicker(500 * time.Millisecond)
	defer ticker.Stop()

	for {
		select {
		case <-r.stopTick:
			return
		case <-ticker.C:
			r.mu.Lock()
			if r.state == StateRecording {
				status := Status{
					State:       StateRecording,
					StartedAt:   &r.started,
					ElapsedSecs: time.Since(r.started).Seconds(),
					Device:      r.device,
				}
				select {
				case r.events <- status:
				default:
				}
			}
			r.mu.Unlock()
		}
	}
}

func (r *Recorder) recordingIndexPath() string {
	home, _ := os.UserHomeDir()
	return filepath.Join(home, ".go-music", "recordings.json")
}

func (r *Recorder) loadRecordingIndex() ([]SavedRecording, error) {
	data, err := os.ReadFile(r.recordingIndexPath())
	if err != nil {
		if os.IsNotExist(err) {
			return []SavedRecording{}, nil
		}
		return nil, err
	}

	var recordings []SavedRecording
	if err := json.Unmarshal(data, &recordings); err != nil {
		return nil, err
	}
	return recordings, nil
}

func (r *Recorder) saveRecordingIndex(recordings []SavedRecording) error {
	data, err := json.MarshalIndent(recordings, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(r.recordingIndexPath(), data, 0644)
}

func (r *Recorder) appendRecordingIndex(rec SavedRecording) error {
	recordings, err := r.loadRecordingIndex()
	if err != nil {
		recordings = []SavedRecording{}
	}
	recordings = append([]SavedRecording{rec}, recordings...)
	return r.saveRecordingIndex(recordings)
}

func copyFile(src, dst string) error {
	data, err := os.ReadFile(src)
	if err != nil {
		return err
	}
	return os.WriteFile(dst, data, 0644)
}
