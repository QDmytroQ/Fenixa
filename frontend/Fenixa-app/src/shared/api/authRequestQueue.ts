import type { AxiosRequestConfig } from 'axios'

/** Serializes recovery from an expired access token so every failed request retries after one session restore. */
export class AuthRequestQueue {
  private pending: Array<{ resolve: () => void; reject: (reason: unknown) => void }> = []
  private refreshing = false

  enqueue(refresh: () => Promise<void>) {
    return new Promise<void>((resolve, reject) => {
      this.pending.push({ resolve, reject })
      if (this.refreshing) return

      this.refreshing = true
      refresh()
        .then(() => this.flush())
        .catch((reason: unknown) => this.flush(reason))
        .finally(() => { this.refreshing = false })
    })
  }

  retry<T>(config: AxiosRequestConfig, send: (request: AxiosRequestConfig) => Promise<T>, refresh: () => Promise<void>) {
    return this.enqueue(refresh).then(() => send(config))
  }

  private flush(reason?: unknown) {
    const pending = this.pending.splice(0)
    pending.forEach(({ resolve, reject }) => reason === undefined ? resolve() : reject(reason))
  }
}
