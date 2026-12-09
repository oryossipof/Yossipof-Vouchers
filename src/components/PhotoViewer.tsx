import { useEffect, useRef } from 'react'

interface PhotoViewerProps {
  src: string
  alt: string
  onClose: () => void
}

/**
 * A voucher photo at full size. The card shows a cropped 9rem strip, which is
 * fine for recognising a voucher but useless for reading a barcode or the small
 * print, so tapping it opens the whole image fitted to the screen. Pinch-zoom
 * still works on top of that, since the viewport does not disable scaling.
 *
 * On a phone the instinct for closing a full-screen view is the back button,
 * and without help that would leave the page instead. Opening therefore pushes
 * a history entry of its own, and back pops it. The X, Escape and a tap outside
 * the image all go back too, so the entry never lingers.
 */
export function PhotoViewer({ src, alt, onClose }: PhotoViewerProps) {
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    // Keep the router's own state (its index) so it sees the same location
    // when this entry is popped and does nothing. Skip the push if the entry
    // is already there, as on React's dev double-mount.
    if (!window.history.state?.photoViewer) {
      window.history.pushState({ ...window.history.state, photoViewer: true }, '')
    }

    function handlePop() {
      if (!window.history.state?.photoViewer) onCloseRef.current()
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') requestClose()
    }
    closeFallback = () => onCloseRef.current()
    window.addEventListener('popstate', handlePop)
    document.addEventListener('keydown', handleKey)

    // The page behind should not scroll while the photo is up.
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    return () => {
      closeFallback = null
      window.removeEventListener('popstate', handlePop)
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previousOverflow
    }
  }, [])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 px-3 pb-3 pt-16"
      onClick={requestClose}
    >
      <img
        src={src}
        alt={alt}
        className="max-h-full max-w-full select-none rounded-lg object-contain"
        // A tap on the photo itself keeps it open; only the dark area closes.
        onClick={(e) => e.stopPropagation()}
      />
      <button
        ref={closeButtonRef}
        type="button"
        onClick={requestClose}
        aria-label="סגירת התמונה"
        className="absolute end-3 top-[max(0.75rem,env(safe-area-inset-top))] flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
          <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  )
}

/**
 * Every way of closing goes through the history entry: popping it fires the
 * popstate handler, which is what actually closes the viewer. That way the
 * entry never outlives the viewer and back never has to be pressed twice.
 */
let closeFallback: (() => void) | null = null

function requestClose(e?: { stopPropagation?: () => void }) {
  e?.stopPropagation?.()
  if (window.history.state?.photoViewer) window.history.back()
  // The entry is gone (something else rewrote history): close directly.
  else closeFallback?.()
}
