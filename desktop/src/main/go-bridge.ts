import { spawn, ChildProcess } from 'child_process'
import { createInterface } from 'readline'

type ResponseHandler = {
  resolve: (result: unknown) => void
  reject: (error: Error) => void
}

type EventCallback = (data: unknown) => void

export class GoBridge {
  private process: ChildProcess | null = null
  private requestId = 0
  private pending = new Map<number, ResponseHandler>()
  private eventListeners = new Map<string, Set<EventCallback>>()
  private binaryPath: string

  constructor(binaryPath: string) {
    this.binaryPath = binaryPath
  }

  start(): void {

    this.process = spawn(this.binaryPath, [], {
      stdio: ['pipe', 'pipe', 'pipe']
    })

    const rl = createInterface({ input: this.process.stdout! })
    rl.on('line', (line: string) => {
      try {
        const msg = JSON.parse(line)

        // Event (no id, has event field)
        if (msg.event) {
          const listeners = this.eventListeners.get(msg.event)
          if (listeners) {
            listeners.forEach(cb => cb(msg.data))
          }
          return
        }

        // Response (has id)
        const handler = this.pending.get(msg.id)
        if (handler) {
          this.pending.delete(msg.id)
          if (msg.error) {
            handler.reject(new Error(msg.error.message))
          } else {
            handler.resolve(msg.result)
          }
        }
      } catch {
        // Ignore unparseable lines (e.g. Go log output)
      }
    })

    this.process.stderr?.on('data', (data: Buffer) => {
      console.error('[go-music]', data.toString())
    })

    this.process.on('exit', (code) => {
      console.log('[go-music] process exited with code', code)
      // Reject all pending requests
      for (const [, handler] of this.pending) {
        handler.reject(new Error('Go process exited'))
      }
      this.pending.clear()
    })
  }

  async invoke(method: string, params?: unknown): Promise<unknown> {
    if (!this.process || !this.process.stdin) {
      throw new Error('Go process not running')
    }

    const id = ++this.requestId
    const request = JSON.stringify({ id, method, params }) + '\n'

    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.process!.stdin!.write(request, (err) => {
        if (err) {
          this.pending.delete(id)
          reject(err)
        }
      })

      // Timeout after 30 seconds
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id)
          reject(new Error(`Request timeout: ${method}`))
        }
      }, 30000)
    })
  }

  onEvent(event: string, callback: EventCallback): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, new Set())
    }
    this.eventListeners.get(event)!.add(callback)
  }

  offEvent(event: string, callback: EventCallback): void {
    this.eventListeners.get(event)?.delete(callback)
  }

  stop(): void {
    if (this.process) {
      this.process.kill()
      this.process = null
    }
  }
}
