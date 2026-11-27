import { useEffect } from 'react'

export interface ToastMsg {
  id: number
  text: string
  tone?: 'info' | 'error' | 'success'
}

export function Toast({ toast, onDone }: { toast: ToastMsg | null; onDone: () => void }) {
  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(onDone, 4200)
    return () => window.clearTimeout(id)
  }, [toast, onDone])

  return (
    <div className="toast-zone" aria-live="polite" role="status">
      {toast && (
        <div key={toast.id} className={`toast ${toast.tone ?? 'info'}`}>
          {toast.text}
        </div>
      )}
    </div>
  )
}
