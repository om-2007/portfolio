import { useEffect, useRef, useCallback } from 'react'

const SYMBOLS = ['{', '}', '<', '>', '/', '=>', '0', '1', '()', '[]', ':', '=', '+', '-', '*', '|', '&', '~', '#', 'AI', 'fn', 'let', 'const', '->', '::', '?.', '??']
const COLORS = ['#c084fc', '#6366f1', '#a78bfa', '#8b5cf6', '#7c3aed', '#06b6d4', '#ec4899']

function randomItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)]
}

export default function CursorTrail() {
    const canvasRef = useRef(null)
    const particlesRef = useRef([])
    const mouseRef = useRef({ x: -100, y: -100, prevX: -100, prevY: -100, moving: false })
    const rafRef = useRef(null)
    const idleTimerRef = useRef(null)
    const lastSpawnRef = useRef(0)
    const dimsRef = useRef({ w: 0, h: 0 })
    const reducedRef = useRef(false)

    const resetMoving = useCallback(() => {
        mouseRef.current.moving = false
    }, [])

    const handleMouseMove = useCallback((e) => {
        const mx = e.clientX
        const my = e.clientY
        const prev = mouseRef.current
        const dist = Math.hypot(mx - prev.x, my - prev.y)
        prev.prevX = prev.x
        prev.prevY = prev.y
        prev.x = mx
        prev.y = my
        prev.moving = dist > 3
        // Reset idle debounce: moving stays true until 150ms after last movement
        if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
        idleTimerRef.current = setTimeout(resetMoving, 150)
    }, [resetMoving])

    const handleTouchMove = useCallback((e) => {
        const touch = e.touches[0]
        if (!touch) return
        const prev = mouseRef.current
        prev.prevX = prev.x
        prev.prevY = prev.y
        prev.x = touch.clientX
        prev.y = touch.clientY
        prev.moving = true
        if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
        idleTimerRef.current = setTimeout(resetMoving, 150)
    }, [resetMoving])

    useEffect(() => {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
        reducedRef.current = mq.matches
        const onChange = (e) => { reducedRef.current = e.matches }
        mq.addEventListener('change', onChange)
        return () => mq.removeEventListener('change', onChange)
    }, [])

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return

        const ctx = canvas.getContext('2d')
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        const reduced = reducedRef.current
        const MAX = reduced ? 30 : 100
        const CONNECT = reduced ? 100 : 150
        const INTERVAL = reduced ? 80 : 35
        const SPEED = reduced ? 0.15 : 0.4

        function resize() {
            const w = window.innerWidth
            const h = window.innerHeight
            dimsRef.current = { w, h }
            canvas.width = Math.round(w * dpr)
            canvas.height = Math.round(h * dpr)
            canvas.style.width = w + 'px'
            canvas.style.height = h + 'px'
        }
        resize()
        window.addEventListener('resize', resize)

        function spawn(count) {
            const p = particlesRef.current
            const m = mouseRef.current
            for (let i = 0; i < count; i++) {
                const particle = {
                    x: m.x + (Math.random() - 0.5) * 20,
                    y: m.y + (Math.random() - 0.5) * 20,
                    vx: (Math.random() - 0.5) * SPEED,
                    vy: (Math.random() - 0.5) * SPEED,
                    size: 10 + Math.random() * 16,
                    life: 0.5 + Math.random() * 0.5,
                    decay: 0.006 + Math.random() * 0.006,
                    symbol: randomItem(SYMBOLS),
                    color: randomItem(COLORS),
                }
                p.push(particle)
            }
            if (p.length > MAX) p.splice(0, p.length - MAX)
        }

        function tick() {
            const p = particlesRef.current
            const m = mouseRef.current

            // Spawn based on movement — only when recently moving
            const now = performance.now()
            const elapsed = now - lastSpawnRef.current
            if (m.moving && elapsed > INTERVAL && p.length < MAX) {
                spawn(reduced ? 1 : 2)
                lastSpawnRef.current = now
            }

            // Very occasional ambient spawn when idle
            if (!m.moving && Math.random() < 0.003 && p.length < MAX * 0.2) {
                spawn(1)
            }

            // Update particles
            for (let i = p.length - 1; i >= 0; i--) {
                const pt = p[i]
                pt.x += pt.vx
                pt.y += pt.vy
                pt.vy -= 0.004
                pt.vx *= 0.996
                pt.life -= pt.decay
                if (pt.life <= 0) {
                    p.splice(i, 1)
                }
            }

            // Draw — reset transform for CSS-pixel space
            ctx.setTransform(1, 0, 0, 1, 0, 0)
            ctx.clearRect(0, 0, canvas.width, canvas.height)
            ctx.scale(dpr, dpr)

            // Connection lines
            for (let i = 0; i < p.length; i++) {
                const a = p[i]
                for (let j = i + 1; j < p.length; j++) {
                    const b = p[j]
                    const dx = a.x - b.x
                    const dy = a.y - b.y
                    const dist = Math.hypot(dx, dy)
                    if (dist < CONNECT) {
                        const alpha = (1 - dist / CONNECT) * Math.min(a.life, b.life) * 0.2
                        ctx.beginPath()
                        ctx.moveTo(a.x, a.y)
                        ctx.lineTo(b.x, b.y)
                        ctx.strokeStyle = `rgba(192, 132, 252, ${alpha})`
                        ctx.lineWidth = 0.6
                        ctx.stroke()
                    }
                }
            }

            // Symbol particles
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            for (const pt of p) {
                const alpha = pt.life * 0.65
                ctx.font = `${pt.size}px "ui-monospace", "Consolas", monospace`
                ctx.shadowColor = pt.color
                ctx.shadowBlur = pt.life * 12
                ctx.globalAlpha = alpha
                ctx.fillStyle = pt.color
                ctx.fillText(pt.symbol, pt.x, pt.y)
            }

            ctx.shadowBlur = 0
            ctx.globalAlpha = 1

            rafRef.current = requestAnimationFrame(tick)
        }

        rafRef.current = requestAnimationFrame(tick)

        window.addEventListener('mousemove', handleMouseMove, { passive: true })
        window.addEventListener('touchmove', handleTouchMove, { passive: true })

        return () => {
            cancelAnimationFrame(rafRef.current)
            if (idleTimerRef.current) clearTimeout(idleTimerRef.current)
            window.removeEventListener('resize', resize)
            window.removeEventListener('mousemove', handleMouseMove)
            window.removeEventListener('touchmove', handleTouchMove)
            particlesRef.current = []
        }
    }, [handleMouseMove, handleTouchMove])

    return (
        <canvas
            ref={canvasRef}
            className="cursor-trail-canvas"
            aria-hidden="true"
        />
    )
}