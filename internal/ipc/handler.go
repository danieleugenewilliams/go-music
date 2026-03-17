package ipc

import (
	"encoding/json"

	"github.com/danielwilliams/go-music/internal/config"
	"github.com/danielwilliams/go-music/internal/devices"
	"github.com/danielwilliams/go-music/internal/recording"
)

// Handler routes IPC requests to the appropriate service.
type Handler struct {
	recorder *recording.Recorder
	devices  *devices.Service
	config   *config.Config
}

// NewHandler creates a new IPC handler.
func NewHandler(recorder *recording.Recorder, devices *devices.Service, cfg *config.Config) *Handler {
	return &Handler{
		recorder: recorder,
		devices:  devices,
		config:   cfg,
	}
}

// Handle dispatches a request to the appropriate method handler.
func (h *Handler) Handle(req Request) Response {
	switch req.Method {
	// Setup
	case "setup.status":
		return h.handleSetupStatus(req)
	case "setup.checkBlackhole":
		return h.handleCheckBlackhole(req)

	// Devices
	case "devices.list":
		return h.handleDevicesList(req)

	// Recording
	case "recording.start":
		return h.handleRecordingStart(req)
	case "recording.stop":
		return h.handleRecordingStop(req)
	case "recording.status":
		return h.handleRecordingStatus(req)
	case "recording.save":
		return h.handleRecordingSave(req)
	case "recording.discard":
		return h.handleRecordingDiscard(req)

	// Recordings library
	case "recordings.list":
		return h.handleRecordingsList(req)
	case "recordings.delete":
		return h.handleRecordingsDelete(req)

	// Settings
	case "settings.get":
		return h.handleSettingsGet(req)
	case "settings.update":
		return h.handleSettingsUpdate(req)

	default:
		return ErrorResponse(req.ID, "method_not_found", "unknown method: "+req.Method)
	}
}

func (h *Handler) handleSetupStatus(req Request) Response {
	hasBlackhole := h.devices.HasBlackhole()
	return SuccessResponse(req.ID, map[string]interface{}{
		"blackhole_detected": hasBlackhole,
		"setup_complete":     hasBlackhole && h.config.SetupComplete,
	})
}

func (h *Handler) handleCheckBlackhole(req Request) Response {
	h.devices.Refresh()
	hasBlackhole := h.devices.HasBlackhole()
	return SuccessResponse(req.ID, map[string]interface{}{
		"blackhole_detected": hasBlackhole,
	})
}

func (h *Handler) handleDevicesList(req Request) Response {
	deviceList := h.devices.List()
	return SuccessResponse(req.ID, deviceList)
}

func (h *Handler) handleRecordingStart(req Request) Response {
	var params struct {
		Device string `json:"device,omitempty"`
	}
	if req.Params != nil {
		json.Unmarshal(req.Params, &params)
	}

	device := params.Device
	if device == "" {
		device = h.config.Audio.Device
	}

	status, err := h.recorder.Start(device)
	if err != nil {
		return ErrorResponse(req.ID, "recording_error", err.Error())
	}
	return SuccessResponse(req.ID, status)
}

func (h *Handler) handleRecordingStop(req Request) Response {
	status, err := h.recorder.Stop()
	if err != nil {
		return ErrorResponse(req.ID, "recording_error", err.Error())
	}
	return SuccessResponse(req.ID, status)
}

func (h *Handler) handleRecordingStatus(req Request) Response {
	status := h.recorder.Status()
	return SuccessResponse(req.ID, status)
}

func (h *Handler) handleRecordingSave(req Request) Response {
	var params struct {
		FileName string `json:"file_name"`
		Location string `json:"location"`
	}
	if err := json.Unmarshal(req.Params, &params); err != nil {
		return ErrorResponse(req.ID, "invalid_params", "file_name and location required")
	}

	if params.Location == "" {
		params.Location = h.config.File.DefaultLocation
	}

	rec, err := h.recorder.Save(params.FileName, params.Location)
	if err != nil {
		return ErrorResponse(req.ID, "save_error", err.Error())
	}
	return SuccessResponse(req.ID, rec)
}

func (h *Handler) handleRecordingDiscard(req Request) Response {
	if err := h.recorder.Discard(); err != nil {
		return ErrorResponse(req.ID, "discard_error", err.Error())
	}
	return SuccessResponse(req.ID, map[string]bool{"discarded": true})
}

func (h *Handler) handleRecordingsList(req Request) Response {
	recordings, err := h.recorder.ListRecordings()
	if err != nil {
		return ErrorResponse(req.ID, "list_error", err.Error())
	}
	return SuccessResponse(req.ID, recordings)
}

func (h *Handler) handleRecordingsDelete(req Request) Response {
	var params struct {
		ID string `json:"id"`
	}
	if err := json.Unmarshal(req.Params, &params); err != nil {
		return ErrorResponse(req.ID, "invalid_params", "id required")
	}

	if err := h.recorder.DeleteRecording(params.ID); err != nil {
		return ErrorResponse(req.ID, "delete_error", err.Error())
	}
	return SuccessResponse(req.ID, map[string]bool{"deleted": true})
}

func (h *Handler) handleSettingsGet(req Request) Response {
	return SuccessResponse(req.ID, h.config.Settings())
}

func (h *Handler) handleSettingsUpdate(req Request) Response {
	var settings config.Settings
	if err := json.Unmarshal(req.Params, &settings); err != nil {
		return ErrorResponse(req.ID, "invalid_params", "invalid settings format")
	}

	if err := h.config.Update(settings); err != nil {
		return ErrorResponse(req.ID, "settings_error", err.Error())
	}
	return SuccessResponse(req.ID, h.config.Settings())
}
