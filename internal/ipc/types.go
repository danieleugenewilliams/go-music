package ipc

import "encoding/json"

// Request is a JSON-RPC request from Electron.
type Request struct {
	ID     int             `json:"id"`
	Method string          `json:"method"`
	Params json.RawMessage `json:"params,omitempty"`
}

// Response is a JSON-RPC response to Electron.
type Response struct {
	ID     int         `json:"id"`
	Result interface{} `json:"result,omitempty"`
	Error  *RPCError   `json:"error,omitempty"`
}

// RPCError is a JSON-RPC error object.
type RPCError struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

// Event is an unsolicited message pushed from Go to Electron.
type Event struct {
	Event string      `json:"event"`
	Data  interface{} `json:"data"`
}

// SuccessResponse creates a response with a result.
func SuccessResponse(id int, result interface{}) Response {
	return Response{ID: id, Result: result}
}

// ErrorResponse creates a response with an error.
func ErrorResponse(id int, code string, message string) Response {
	return Response{ID: id, Error: &RPCError{Code: code, Message: message}}
}
