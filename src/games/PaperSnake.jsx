import { useEffect, useRef, useState, useCallback } from 'react'
import { makeTone, rand, clamp, readBest, writeBest } from './sound'
import FullscreenButton from './FullscreenButton'
import { INK, INK_SOFT, PAPER, PAPER_CARD, LINE, ACCENT, ACCENT_DARK } from './hopeDraw'

/* Paper Snake — eat orange pages, grow long, don't bite yourself. */

const W = 960
const H = 480
const OX = 20
const OY = 20
const CELL = 40
const COLS = 23
const ROWS = 11
const BEST_KEY = 'paper-snake-best'

function spawnFood(snake) {
    for (let tries = 0; tries < 200; tries++) {
        const cell = { x: Math.floor(rand(0, COLS)), y: Math.floor(rand(0, ROWS)) }
        if (!snake.some((s) => s.x === cell.x && s.y === cell.y)) return cell
    }
    return { x: 0, y: 0 }
}

function freshWorld() {
    const snake = [
        { x: 8, y: 5 }, { x: 7, y: 5 }, { x: 6, y: 5 }, { x: 5, y: 5 },
    ]
    return {
        snake,
        dir: { x: 1, y: 0 },
        queue: [],
        food: spawnFood(snake),
        acc: 0,
        eaten: 0,
        particles: [],
        popups: [],
        shake: 0,
        flash: 0,
        t: 0,
    }
}

function drawPageFood(ctx, cx, cy, t, phase) {
    ctx.save()
    ctx.translate(cx, cy + Math.sin(t * 0.08 + phase) * 2)
    ctx.rotate(Math.sin(t * 0.06 + phase) * 0.18)
    ctx.beginPath()
    ctx.roundRect(-9, -12, 18, 24, 2)
    ctx.fillStyle = PAPER_CARD
    ctx.fill()
    ctx.lineWidth = 1.6
    ctx.strokeStyle = INK
    ctx.stroke()
    ctx.fillStyle = ACCENT
    ctx.beginPath()
    ctx.moveTo(2, -12)
    ctx.lineTo(9, -5)
    ctx.lineTo(2, -5)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = 'rgba(23,21,15,0.55)'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(-4.5, -1)
    ctx.lineTo(4.5, -1)
    ctx.moveTo(-4.5, 4)
    ctx.lineTo(4.5, 4)
    ctx.moveTo(-4.5, 9)
    ctx.lineTo(1.5, 9)
    ctx.stroke()
    ctx.restore()
}

function drawSnake(ctx, g) {
    const { snake, dir } = g
    /* body from tail to neck */
    for (let i = snake.length - 1; i >= 1; i--) {
        const s = snake[i]
        const x = OX + s.x * CELL
        const y = OY + s.y * CELL
        ctx.beginPath()
        ctx.roundRect(x + 3, y + 3, CELL - 6, CELL - 6, 10)
        ctx.fillStyle = i % 2 === 0 ? INK_SOFT : '#33302a'
        ctx.fill()
        if (i % 3 === 0) {
            ctx.fillStyle = 'rgba(246,241,231,0.5)'
            ctx.beginPath()
            ctx.arc(x + CELL / 2, y + CELL / 2, 3, 0, Math.PI * 2)
            ctx.fill()
        }
    }
    /* head — little Hope face */
    const head = snake[0]
    const hx = OX + head.x * CELL
    const hy = OY + head.y * CELL
    const cx = hx + CELL / 2
    const cy = hy + CELL / 2
    ctx.beginPath()
    ctx.roundRect(hx + 1, hy + 1, CELL - 2, CELL - 2, 12)
    ctx.fillStyle = PAPER_CARD
    ctx.fill()
    ctx.lineWidth = 2.2
    ctx.strokeStyle = INK
    ctx.stroke()
    /* face screen oriented by direction */
    ctx.save()
    ctx.translate(cx, cy)
    const ang = dir.x === 1 ? 0 : dir.x === -1 ? Math.PI : dir.y === 1 ? Math.PI / 2 : -Math.PI / 2
    ctx.rotate(ang)
    ctx.beginPath()
    ctx.roundRect(-11, -8, 22, 16, 6)
    ctx.fillStyle = INK
    ctx.fill()
    ctx.fillStyle = PAPER
    ctx.beginPath()
    ctx.arc(2, -3.5, 2, 0, Math.PI * 2)
    ctx.arc(2, 3.5, 2, 0, Math.PI * 2)
    ctx.fill()
    /* tongue flick */
    if (Math.floor(g.t * 3) % 4 === 0) {
        ctx.strokeStyle = ACCENT
        ctx.lineWidth = 2
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(11, 0)
        ctx.lineTo(17, 0)
        ctx.moveTo(17, 0)
        ctx.lineTo(20, -2.5)
        ctx.moveTo(17, 0)
        ctx.lineTo(20, 2.5)
        ctx.stroke()
    }
    ctx.restore()
}

export default function PaperSnake() {
    const canvasRef = useRef(null)
    const frameRef = useRef(null)
    const worldRef = useRef(freshWorld())
    const rafRef = useRef(null)
    const audioRef = useRef(null)
    const touchRef = useRef(null)
    const phaseRef = useRef('idle')
    const soundRef = useRef(true)

    const [phase, setPhase] = useState('idle')
    const [score, setScore] = useState(0)
    const [pages, setPages] = useState(0)
    const [soundOn, setSoundOn] = useState(true)
    const [isNewBest, setIsNewBest] = useState(false)
    const [best, setBest] = useState(() => readBest(BEST_KEY))

    const tone = useCallback(makeTone(audioRef, soundRef), [])
    const sfxEat = useCallback(() => { tone(880, 880, 0.07, 'sine', 0.05); tone(1318, 1318, 0.1, 'sine', 0.045, 0.06) }, [tone])
    const sfxCrash = useCallback(() => tone(240, 55, 0.32, 'sawtooth', 0.07), [tone])
    const sfxTurn = useCallback(() => tone(300, 360, 0.04, 'square', 0.015), [tone])

    const setPhaseBoth = useCallback((p) => { phaseRef.current = p; setPhase(p) }, [])

    const burst = useCallback((x, y, n, color) => {
        const g = worldRef.current
        for (let i = 0; i < n; i++) {
            g.particles.push({ x, y, vx: rand(-2.6, 2.6), vy: rand(-2.6, 0.5), r: rand(1.8, 3.6), life: rand(22, 42), maxLife: 42, color })
        }
    }, [])

    const setDir = useCallback((x, y) => {
        const g = worldRef.current
        const last = g.queue[g.queue.length - 1] || g.dir
        if (last.x === -x && last.y === -y) return
        if (last.x === x && last.y === y) return
        if (g.queue.length < 3) {
            g.queue.push({ x, y })
            sfxTurn()
        }
    }, [sfxTurn])

    const startGame = useCallback(() => {
        worldRef.current = freshWorld()
        setScore(0)
        setPages(0)
        setIsNewBest(false)
        setPhaseBoth('playing')
        frameRef.current?.focus({ preventScroll: true })
    }, [setPhaseBoth])

    const togglePause = useCallback(() => {
        if (phaseRef.current === 'playing') setPhaseBoth('paused')
        else if (phaseRef.current === 'paused') setPhaseBoth('playing')
    }, [setPhaseBoth])

    const crash = useCallback(() => {
        const g = worldRef.current
        g.shake = 10
        g.flash = 0.55
        const head = g.snake[0]
        burst(OX + head.x * CELL + CELL / 2, OY + head.y * CELL + CELL / 2, 26, ACCENT)
        sfxCrash()
        const finalScore = g.eaten * 10
        setScore(finalScore)
        setBest((prev) => {
            if (finalScore > prev) {
                setIsNewBest(true)
                writeBest(BEST_KEY, finalScore)
                return finalScore
            }
            return prev
        })
        setPhaseBoth('over')
    }, [burst, sfxCrash, setPhaseBoth])

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        canvas.width = W * dpr
        canvas.height = H * dpr
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        let last = performance.now()

        const loop = (now) => {
            const dtMs = Math.min(now - last, 50)
            last = now
            const dtF = clamp(dtMs / 16.667, 0, 2)
            const g = worldRef.current
            const ph = phaseRef.current
            g.t += dtF * 0.05

            if (ph === 'playing') {
                const stepMs = Math.max(72, 158 - g.eaten * 5)
                g.acc += dtMs
                while (g.acc >= stepMs && phaseRef.current === 'playing') {
                    g.acc -= stepMs
                    if (g.queue.length) g.dir = g.queue.shift()
                    const head = g.snake[0]
                    const next = { x: head.x + g.dir.x, y: head.y + g.dir.y }
                    const hitWall = next.x < 0 || next.y < 0 || next.x >= COLS || next.y >= ROWS
                    const hitSelf = g.snake.some((s, i) => i > 0 && s.x === next.x && s.y === next.y)
                    if (hitWall || hitSelf) { crash(); break }
                    g.snake.unshift(next)
                    if (next.x === g.food.x && next.y === g.food.y) {
                        g.eaten += 1
                        setPages(g.eaten)
                        setScore(g.eaten * 10)
                        g.popups.push({ x: OX + next.x * CELL + CELL / 2, y: OY + next.y * CELL - 6, text: '+10', life: 45 })
                        burst(OX + next.x * CELL + CELL / 2, OY + next.y * CELL + CELL / 2, 10, ACCENT)
                        g.food = spawnFood(g.snake)
                        sfxEat()
                    } else {
                        g.snake.pop()
                    }
                }
            }

            if (ph !== 'paused') {
                for (const pt of g.particles) { pt.x += pt.vx * dtF; pt.y += pt.vy * dtF; pt.vy += 0.1 * dtF; pt.life -= dtF }
                g.particles = g.particles.filter((p) => p.life > 0)
                for (const p of g.popups) { p.y -= 0.8 * dtF; p.life -= dtF }
                g.popups = g.popups.filter((p) => p.life > 0)
            }
            if (g.shake > 0.2) g.shake *= Math.pow(0.88, dtF); else g.shake = 0
            if (g.flash > 0) g.flash = Math.max(0, g.flash - dtF * 0.03)

            /* draw */
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            if (g.shake > 0 && !reduced) ctx.translate(rand(-g.shake, g.shake) * 0.5, rand(-g.shake, g.shake) * 0.35)
            const grad = ctx.createLinearGradient(0, 0, 0, H)
            grad.addColorStop(0, '#fdfaf2')
            grad.addColorStop(1, '#f3ead3')
            ctx.fillStyle = grad
            ctx.fillRect(-20, -20, W + 40, H + 40)

            /* board */
            ctx.beginPath()
            ctx.roundRect(OX - 8, OY - 8, COLS * CELL + 16, ROWS * CELL + 16, 14)
            ctx.fillStyle = PAPER_CARD
            ctx.fill()
            ctx.lineWidth = 3
            ctx.strokeStyle = INK
            ctx.stroke()
            ctx.fillStyle = 'rgba(23,21,15,0.14)'
            for (let gx = 1; gx < COLS; gx++) {
                for (let gy = 1; gy < ROWS; gy++) {
                    ctx.beginPath()
                    ctx.arc(OX + gx * CELL, OY + gy * CELL, 1.6, 0, Math.PI * 2)
                    ctx.fill()
                }
            }
            void LINE

            drawPageFood(ctx, OX + g.food.x * CELL + CELL / 2, OY + g.food.y * CELL + CELL / 2, g.t, g.food.x * 1.7 + g.food.y)
            drawSnake(ctx, g)

            for (const pt of g.particles) {
                ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1)
                ctx.fillStyle = pt.color
                ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill()
            }
            ctx.globalAlpha = 1
            ctx.font = '700 17px "JetBrains Mono", monospace'
            ctx.textAlign = 'center'
            for (const p of g.popups) {
                ctx.globalAlpha = clamp(p.life / 45, 0, 1)
                ctx.fillStyle = ACCENT_DARK
                ctx.fillText(p.text, p.x, p.y)
            }
            ctx.globalAlpha = 1
            if (g.flash > 0 && !reduced) {
                ctx.fillStyle = `rgba(228,87,46,${g.flash * 0.35})`
                ctx.fillRect(-20, -20, W + 40, H + 40)
            }

            rafRef.current = requestAnimationFrame(loop)
        }
        rafRef.current = requestAnimationFrame(loop)
        return () => cancelAnimationFrame(rafRef.current)
    }, [crash, burst, sfxEat])

    useEffect(() => {
        const onKey = (e) => {
            const code = e.code
            const inFrame = frameRef.current?.contains(document.activeElement)
            if (phaseRef.current === 'playing') {
                const dirs = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }
                if (dirs[code]) { e.preventDefault(); setDir(dirs[code][0], dirs[code][1]) }
                else if (code === 'KeyP' || code === 'Escape') togglePause()
            } else if (inFrame) {
                if (code === 'Space' || code === 'Enter') {
                    e.preventDefault()
                    if (phaseRef.current === 'idle' || phaseRef.current === 'over') startGame()
                    else if (phaseRef.current === 'paused') togglePause()
                } else if (code === 'KeyP' && phaseRef.current === 'paused') togglePause()
            }
        }
        window.addEventListener('keydown', onKey)
        const onVis = () => { if (document.hidden && phaseRef.current === 'playing') setPhaseBoth('paused') }
        document.addEventListener('visibilitychange', onVis)
        return () => {
            window.removeEventListener('keydown', onKey)
            document.removeEventListener('visibilitychange', onVis)
        }
    }, [setDir, startGame, togglePause, setPhaseBoth])

    const onTouchStart = (e) => {
        const t = e.touches[0]
        touchRef.current = { x: t.clientX, y: t.clientY }
    }
    const onTouchEnd = (e) => {
        if (!touchRef.current || phaseRef.current !== 'playing') return
        const t = e.changedTouches[0]
        const dx = t.clientX - touchRef.current.x
        const dy = t.clientY - touchRef.current.y
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
        if (Math.abs(dx) > Math.abs(dy)) setDir(dx > 0 ? 1 : -1, 0)
        else setDir(0, dy > 0 ? 1 : -1)
    }

    const toggleSound = () => {
        const next = !soundOn
        setSoundOn(next)
        soundRef.current = next
    }

    const mainLabel = phase === 'idle' ? 'Start slithering' : phase === 'playing' ? 'Pause' : phase === 'paused' ? 'Resume' : 'Play again'
    const pad = (label, x, y, text) => (
        <button
            key={label}
            type="button"
            className="btn secondary snake-pad-btn"
            aria-label={`Move ${label}`}
            onPointerDown={(e) => { e.preventDefault(); if (phaseRef.current === 'playing') setDir(x, y) }}
        >
            {text}
        </button>
    )

    return (
        <div className="game-shell">
            <div className="game-hud">
                <div className="game-hud-item">
                    <span className="game-hud-label">Score</span>
                    <span className="game-score">{score}</span>
                </div>
                <div className="game-hud-item">
                    <span className="game-hud-label">Best</span>
                    <span className="game-hud-value">{best}</span>
                </div>
                <div className="game-hud-item">
                    <span className="game-hud-label">Pages</span>
                    <span className="game-hud-value game-pages">{pages} ✎</span>
                </div>
                <div className="game-hud-actions">
                    <FullscreenButton />
                    <button type="button" className="btn secondary game-sound-btn" onClick={toggleSound} aria-pressed={soundOn}>
                        {soundOn ? 'Sound on' : 'Sound off'}
                    </button>
                    <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={() => {
                        if (phase === 'playing' || phase === 'paused') togglePause()
                        else startGame()
                    }}>
                        {mainLabel}
                    </button>
                </div>
            </div>

            <div
                className="game-frame"
                ref={frameRef}
                tabIndex={0}
                role="application"
                aria-label="Paper Snake game. Use arrow keys, WASD, swipe, or the D-pad to steer."
                onTouchStart={onTouchStart}
                onTouchEnd={onTouchEnd}
            >
                <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />
                {phase === 'idle' && (
                    <div className="game-overlay">
                        <p className="game-overlay-eyebrow">Arrows / WASD / swipe to steer</p>
                        <h3 className="game-overlay-title">Hungry?</h3>
                        <p className="game-overlay-text">Eat orange pages to grow. Walls and your own tail are both bad ideas.</p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                            Start slithering →
                        </button>
                    </div>
                )}
                {phase === 'paused' && (
                    <div className="game-overlay">
                        <h3 className="game-overlay-title">Paused</h3>
                        <p className="game-overlay-text">Snake is holding very still. Impressive.</p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={togglePause}>
                            Resume →
                        </button>
                    </div>
                )}
                {phase === 'over' && (
                    <div className="game-overlay">
                        <p className="game-overlay-eyebrow">{isNewBest ? '★ New best score!' : 'Full. Tired. Cornered.'}</p>
                        <h3 className="game-overlay-title">Game over</h3>
                        <p className="game-overlay-text">Score <strong>{score}</strong> · Best <strong>{best}</strong> · Pages eaten <strong>{pages}</strong></p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                            Slither again →
                        </button>
                    </div>
                )}
            </div>

            <div className="snake-pad" aria-label="On-screen controls">
                {pad('left', -1, 0, '←')}
                {pad('up', 0, -1, '↑')}
                {pad('down', 0, 1, '↓')}
                {pad('right', 1, 0, '→')}
            </div>

            <p className="game-hint">
                <span><kbd>←↑↓→</kbd> / <kbd>WASD</kbd> / swipe — steer</span>
                <span><kbd>P</kbd> — pause</span>
                <span>Pages +10 · Walls = ouch · Tail = also ouch</span>
            </p>
        </div>
    )
}
