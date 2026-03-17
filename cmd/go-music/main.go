package main

import (
	"bufio"
	"encoding/json"
	"log"
	"os"

	"github.com/danielwilliams/go-music/internal/config"
	"github.com/danielwilliams/go-music/internal/devices"
	"github.com/danielwilliams/go-music/internal/ipc"
	"github.com/danielwilliams/go-music/internal/recording"
)

func main() {
	// Load or create config
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("failed to load config: %v", err)
	}

	// Initialize services
	recorder := recording.New(cfg)
	deviceService := devices.New()

	// Create IPC handler
	handler := ipc.NewHandler(recorder, deviceService, cfg)

	// Set up event forwarding: recording status events → stdout
	go func() {
		for event := range recorder.Events() {
			eventMsg := ipc.Event{
				Event: "recording.status",
				Data:  event,
			}
			data, err := json.Marshal(eventMsg)
			if err != nil {
				continue
			}
			os.Stdout.Write(append(data, '\n'))
		}
	}()

	// Main loop: read JSON-RPC requests from stdin, write responses to stdout
	scanner := bufio.NewScanner(os.Stdin)
	scanner.Buffer(make([]byte, 1024*1024), 1024*1024)

	for scanner.Scan() {
		line := scanner.Bytes()

		var req ipc.Request
		if err := json.Unmarshal(line, &req); err != nil {
			resp := ipc.ErrorResponse(0, "parse_error", "invalid JSON")
			data, _ := json.Marshal(resp)
			os.Stdout.Write(append(data, '\n'))
			continue
		}

		resp := handler.Handle(req)
		data, err := json.Marshal(resp)
		if err != nil {
			resp := ipc.ErrorResponse(req.ID, "internal_error", "failed to marshal response")
			data, _ = json.Marshal(resp)
			os.Stdout.Write(append(data, '\n'))
			continue
		}
		os.Stdout.Write(append(data, '\n'))
	}

	// Clean up on exit
	recorder.Shutdown()
}
