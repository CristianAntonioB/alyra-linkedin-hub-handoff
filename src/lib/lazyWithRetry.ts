import { lazy } from 'react'

type LazyFactory = () => Promise<{ default: React.ComponentType<any> }>

export function lazyWithRetry(factory: LazyFactory) {
  return lazy(() =>
    factory().catch((error: unknown) => {
      const key = 'chunk_reload'
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, '1')
        window.location.reload()
        // Return a no-op component — the page will reload before this renders
        return { default: (() => null) as unknown as React.ComponentType }
      }
      sessionStorage.removeItem(key)
      throw error
    }),
  )
}
