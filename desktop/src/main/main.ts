import { app, BrowserWindow, shell, Menu, Tray, ipcMain, nativeImage } from 'electron'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { GoBridge } from './go-bridge'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null

const goBinaryPath = app.isPackaged
  ? join(process.resourcesPath, 'go-music')
  : join(__dirname, '../../dist/go-music')

const goBridge = new GoBridge(goBinaryPath)

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 600,
    minWidth: 700,
    minHeight: 500,
    backgroundColor: '#0f0f0f',
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  })

  // Build the menu
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: app.name,
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: 'Window',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        { type: 'separator' },
        { role: 'front' }
      ]
    }
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)

  // Load the app
  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../dist/index.html'))
  }

  // Open external links in browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('http')) {
      shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function createTray() {
  // Create a simple 16x16 tray icon (circle)
  const icon = nativeImage.createFromBuffer(Buffer.alloc(0))
  tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon)

  updateTrayMenu('idle')

  // Listen for recording status events to update tray
  goBridge.onEvent('recording.status', (data: unknown) => {
    const status = data as { state: string; elapsed_secs: number }
    if (status.state === 'recording') {
      const mins = Math.floor(status.elapsed_secs / 60)
      const secs = Math.floor(status.elapsed_secs % 60)
      updateTrayMenu('recording', `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`)
    } else {
      updateTrayMenu('idle')
    }
  })
}

function updateTrayMenu(state: string, elapsed?: string) {
  if (!tray) return

  const statusLabel = state === 'recording'
    ? `Recording (${elapsed || '00:00'})`
    : 'Idle'

  const toggleLabel = state === 'recording' ? 'Stop Recording' : 'Start Recording'

  const contextMenu = Menu.buildFromTemplate([
    { label: statusLabel, enabled: false },
    { type: 'separator' },
    {
      label: toggleLabel,
      click: async () => {
        if (state === 'recording') {
          await goBridge.invoke('recording.stop')
        } else {
          await goBridge.invoke('recording.start')
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Open Window',
      click: () => {
        if (mainWindow) {
          mainWindow.show()
          mainWindow.focus()
        } else {
          createWindow()
        }
      }
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        app.quit()
      }
    }
  ])

  tray.setContextMenu(contextMenu)
  tray.setToolTip(`Go Music - ${statusLabel}`)
}

// IPC handlers — bridge renderer to Go
ipcMain.handle('go:invoke', async (_event, method: string, params?: unknown) => {
  return goBridge.invoke(method, params)
})

app.whenReady().then(() => {
  goBridge.start()
  createWindow()
  createTray()

  // Forward Go events to renderer
  goBridge.onEvent('recording.status', (data: unknown) => {
    if (mainWindow) {
      mainWindow.webContents.send('go:event', 'recording.status', data)
    }
  })
})

app.on('window-all-closed', () => {
  // Always quit when all windows are closed (close = quit)
  goBridge.stop()
  app.quit()
})

app.on('before-quit', () => {
  goBridge.stop()
})
