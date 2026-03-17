.PHONY: build build-go build-desktop dev dev-go dev-desktop clean

# Build Go binary for current platform
build-go:
	go build -ldflags="-s -w" -o dist/go-music ./cmd/go-music

# Build desktop app
build-desktop:
	cd desktop && npm run build

# Build everything
build: build-go build-desktop

# Run Go backend in dev mode (stdin/stdout)
dev-go:
	go run ./cmd/go-music

# Run desktop in dev mode
dev-desktop:
	cd desktop && npm run electron:dev

# Run both for development
dev: build-go dev-desktop

# Clean build artifacts
clean:
	rm -rf dist/
	rm -rf desktop/dist desktop/dist-electron desktop/release
