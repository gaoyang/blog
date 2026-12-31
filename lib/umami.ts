declare global {
  interface Window {
    umami?: {
      track: (
        event: string,
        data?: Record<string, string>
      ) => Promise<unknown> | undefined
    }
  }
}

export async function trackEvent(event: string, data?: Record<string, string>) {
  try {
    await window.umami?.track(event, data)
  } catch {
    // A failed analytics request should not interrupt the tracked action.
  }
}
