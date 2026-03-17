const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
  // Invoke a Go backend method via IPC
  invoke: (method: string, params?: unknown) => {
    return ipcRenderer.invoke('go:invoke', method, params)
  },

  // Listen for events from Go backend
  on: (event: string, callback: (data: unknown) => void) => {
    const handler = (_event: unknown, eventName: string, data: unknown) => {
      if (eventName === event) {
        callback(data)
      }
    }
    ipcRenderer.on('go:event', handler)
    return () => ipcRenderer.removeListener('go:event', handler)
  },

  platform: process.platform
})
