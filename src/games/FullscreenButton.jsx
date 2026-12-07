import { useEffect, useState, useCallback } from 'react'

/* Fullscreen toggle for a game shell — finds its own .game-shell ancestor.
   Uses the Fullscreen API where available; falls back to a fixed
   full-viewport mode where the API is denied (embedded webviews/iframes). */
export default function FullscreenButton() {
    const [isFs, setIsFs] = useState(false)
    const [fallback, setFallback] = useState(false)

    useEffect(() => {
        const onChange = () => {
            const on = Boolean(document.fullscreenElement)
            setIsFs(on)
            if (on) {
                setFallback(false)
                document.querySelector('.game-shell.fs-fallback')?.classList.remove('fs-fallback')
            }
        }
        document.addEventListener('fullscreenchange', onChange)
        return () => document.removeEventListener('fullscreenchange', onChange)
    }, [])

    const active = isFs || fallback

    useEffect(() => {
        if (!fallback) return
        const onKey = (e) => {
            if (e.key === 'Escape') {
                setFallback(false)
                document.querySelector('.game-shell.fs-fallback')?.classList.remove('fs-fallback')
            }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [fallback])

    const toggle = useCallback(async (e) => {
        const shell = e.currentTarget.closest('.game-shell')
        if (!shell) return
        try {
            if (document.fullscreenElement) {
                await document.exitFullscreen()
                return
            }
            if (fallback) {
                shell.classList.remove('fs-fallback')
                setFallback(false)
                return
            }
            const req = shell.requestFullscreen?.()
            if (req && typeof req.catch === 'function') {
                /* Race the browser's promise: some webviews leave it pending
                   forever or reject it — fall back rather than hang. */
                await Promise.race([
                    req.catch(() => {}),
                    new Promise((r) => setTimeout(r, 600)),
                ]).catch(() => {})
            }
            if (!document.fullscreenElement) {
                shell.classList.add('fs-fallback')
                setFallback(true)
            } else {
                /* Some embedded webviews enter then instantly exit fullscreen.
                   If we're not actually fullscreen shortly after, fall back. */
                setTimeout(() => {
                    if (!document.fullscreenElement) {
                        shell.classList.add('fs-fallback')
                        setFallback(true)
                    }
                }, 900)
            }
        } catch {
            shell.classList.add('fs-fallback')
            setFallback(true)
        }
    }, [fallback])

    return (
        <button
            type="button"
            className="btn secondary game-sound-btn"
            onClick={toggle}
            aria-pressed={active}
            aria-label={active ? 'Exit fullscreen' : 'Enter fullscreen'}
        >
            {active ? '⛶ Exit' : '⛶ Fullscreen'}
        </button>
    )
}
