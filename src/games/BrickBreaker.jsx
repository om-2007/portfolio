import { useEffect, useRef, useState, useCallback } from 'react'
import { makeTone, rand, clamp, readBest, writeBest } from './sound'
import FullscreenButton from './FullscreenButton'
import { INK, ACCENT, ACCENT_DARK, PAPER_2, PAPER_CARD } from './hopeDraw'

/* Brick Breaker — paddle, ball, ink bricks in waves. */

const W = 960
const H = 480
const BEST_KEY = 'brick-breaker-best'
const COLS = 9
const ROWS = 5
const BW = 94
const BH = 24
const GAP = 6
const OX = (W - (COLS * BW + (COLS - 1) * GAP)) / 2
const OY = 62
const ROW_COLORS = ['#221f19', ACCENT_DARK, INK, ACCENT, '#6b6659']
const PADDLE_Y = 438
const PADDLE_W = 116

function makeBricks() {
    const bricks = []
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            bricks.push({ x: OX + c * (BW + GAP), y: OY + r * (BH + GAP), w: BW, h: BH, alive: true, color: ROW_COLORS[r] })
        }
    }
    return bricks
}

function freshWorld() {
    return {
        paddleX: W / 2,
        ball: { x: W / 2, y: PADDLE_Y - 16, vx: 0, vy: 0, stuck: true },
        bricks: makeBricks(),
        particles: [],
        popups: [],
        score: 0,
        lives: 3,
        level: 1,
        ballSpeed: 5.4,
        shake: 0,
        flash: 0,
        t: 0,
    }
}

export default function BrickBreaker() {
    const canvasRef = useRef(null)
    const frameRef = useRef(null)
    const worldRef = useRef(freshWorld())
    const rafRef = useRef(null)
    const audioRef = useRef(null)
    const keysRef = useRef({ left: false, right: false })
    const phaseRef = useRef('idle')
    const soundRef = useRef(true)

    const [phase, setPhase] = useState('idle')
    const [score, setScore] = useState(0)
    const [lives, setLives] = useState(3)
    const [level, setLevel] = useState(1)
    const [soundOn, setSoundOn] = useState(true)
    const [isNewBest, setIsNewBest] = useState(false)
    const [best, setBest] = useState(() => readBest(BEST_KEY))

    const tone = useCallback(makeTone(audioRef, soundRef), [])
    const sfxPaddle = useCallback(() => tone(420, 520, 0.06, 'square', 0.03), [tone])
    const sfxBrick = useCallback((row) => tone(700 - row * 60, 900 - row * 60, 0.06, 'sine', 0.04), [tone])
    const sfxLose = useCallback(() => tone(320, 90, 0.25, 'sawtooth', 0.05), [tone])
    const sfxLevel = useCallback(() => { tone(659, 659, 0.09, 'square', 0.035); tone(880, 880, 0.09, 'square', 0.035, 0.09); tone(1174, 1174, 0.14, 'square', 0.035, 0.18) }, [tone])

    const setPhaseBoth = useCallback((p) => { phaseRef.current = p; setPhase(p) }, [])

    const burst = useCallback((x, y, n, color) => {
        const g = worldRef.current
        for (let i = 0; i < n; i++) {
            g.particles.push({ x, y, vx: rand(-2.8, 2.8), vy: rand(-2.8, 1), r: rand(1.8, 3.6), life: rand(20, 40), maxLife: 40, color })
        }
    }, [])

    const startGame = useCallback(() => {
        worldRef.current = freshWorld()
        setScore(0)
        setLives(3)
        setLevel(1)
        setIsNewBest(false)
        setPhaseBoth('playing')
        frameRef.current?.focus({ preventScroll: true })
    }, [setPhaseBoth])

    const togglePause = useCallback(() => {
        if (phaseRef.current === 'playing') setPhaseBoth('paused')
        else if (phaseRef.current === 'paused') setPhaseBoth('playing')
    }, [setPhaseBoth])

    const finish = useCallback(() => {
        const g = worldRef.current
        setBest((prev) => {
            if (g.score > prev) {
                setIsNewBest(true)
                writeBest(BEST_KEY, g.score)
                return g.score
            }
            return prev
        })
        setPhaseBoth('over')
    }, [setPhaseBoth])

    const launch = useCallback(() => {
        const g = worldRef.current
        if (phaseRef.current !== 'playing' || !g.ball.stuck) return
        const ang = rand(-0.6, 0.6) - Math.PI / 2
        g.ball.vx = Math.cos(ang) * g.ballSpeed
        g.ball.vy = Math.sin(ang) * g.ballSpeed
        g.ball.stuck = false
        tone(520, 780, 0.08, 'square', 0.03)
    }, [tone])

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
                /* safety net: never lose the ball to NaN/zero velocity */
                if (!Number.isFinite(g.ball.x) || !Number.isFinite(g.ball.y) || !Number.isFinite(g.ball.vx) || !Number.isFinite(g.ball.vy) || (!g.ball.stuck && g.ball.vx === 0 && g.ball.vy === 0)) {
                    g.ball.stuck = true
                    g.ball.vx = 0
                    g.ball.vy = 0
                    g.ball.x = g.paddleX
                    g.ball.y = PADDLE_Y - 16
                }
                /* paddle keys */
                if (keysRef.current.left) g.paddleX -= 8.5 * dtF
                if (keysRef.current.right) g.paddleX += 8.5 * dtF
                g.paddleX = clamp(g.paddleX, PADDLE_W / 2 + 8, W - PADDLE_W / 2 - 8)

                if (g.ball.stuck) {
                    g.ball.x = g.paddleX
                    g.ball.y = PADDLE_Y - 16
                } else {
                    /* substep ball for solid collisions */
                    const steps = 3
                    for (let st = 0; st < steps && phaseRef.current === 'playing'; st++) {
                        g.ball.x += g.ball.vx * dtF / steps
                        g.ball.y += g.ball.vy * dtF / steps
                        const b = g.ball
                        if (b.x < 14 + 8) { b.x = 22; b.vx = Math.abs(b.vx) }
                        if (b.x > W - 22) { b.x = W - 22; b.vx = -Math.abs(b.vx) }
                        if (b.y < 14 + 8) { b.y = 22; b.vy = Math.abs(b.vy) }

                        /* paddle */
                        if (b.vy > 0 && b.y + 8 >= PADDLE_Y && b.y - 8 <= PADDLE_Y + 14 && Math.abs(b.x - g.paddleX) <= PADDLE_W / 2 + 8) {
                            const rel = clamp((b.x - g.paddleX) / (PADDLE_W / 2), -1, 1)
                            const speed = Math.hypot(b.vx, b.vy)
                            const ang = -Math.PI / 2 + rel * 1.05
                            b.vx = Math.cos(ang) * speed
                            b.vy = Math.sin(ang) * speed
                            b.y = PADDLE_Y - 10
                            sfxPaddle()
                        }

                        /* bricks */
                        for (const br of g.bricks) {
                            if (!br.alive) continue
                            if (b.x + 8 > br.x && b.x - 8 < br.x + br.w && b.y + 8 > br.y && b.y - 8 < br.y + br.h) {
                                br.alive = false
                                g.score += 10
                                setScore(g.score)
                                burst(b.x, b.y, 8, br.color === '#221f19' ? INK : br.color)
                                sfxBrick(Math.round((br.y - OY) / (BH + GAP)))
                                const overlapX = Math.min(b.x + 8 - br.x, br.x + br.w - (b.x - 8))
                                const overlapY = Math.min(b.y + 8 - br.y, br.y + br.h - (b.y - 8))
                                if (overlapX < overlapY) b.vx = b.x < br.x + br.w / 2 ? -Math.abs(b.vx) : Math.abs(b.vx)
                                else b.vy = b.y < br.y + br.h / 2 ? -Math.abs(b.vy) : Math.abs(b.vy)
                                /* speed up slightly */
                                const sp = Math.hypot(b.vx, b.vy)
                                const ns = Math.min(9, sp + 0.03)
                                b.vx = (b.vx / sp) * ns
                                b.vy = (b.vy / sp) * ns
                                break
                            }
                        }
                    }

                    /* lost ball */
                    if (g.ball.y - 8 > H) {
                        g.lives -= 1
                        setLives(g.lives)
                        g.shake = 8
                        sfxLose()
                        if (g.lives <= 0) {
                            finish()
                        } else {
                            g.ball.stuck = true
                            g.ball.vx = 0
                            g.ball.vy = 0
                            g.popups.push({ x: W / 2, y: 240, text: `${g.lives} ${g.lives === 1 ? 'life' : 'lives'} left`, life: 70 })
                        }
                    }

                    /* level clear */
                    if (phaseRef.current === 'playing' && g.bricks.every((b) => !b.alive)) {
                        g.level += 1
                        setLevel(g.level)
                        g.score += 100
                        setScore(g.score)
                        g.bricks = makeBricks()
                        g.ballSpeed = Math.min(8.5, g.ballSpeed + 0.7)
                        g.ball.stuck = true
                        g.ball.vx = 0
                        g.ball.vy = 0
                        g.flash = 0.4
                        g.popups.push({ x: W / 2, y: 240, text: `LEVEL ${g.level} · +100`, life: 80 })
                        sfxLevel()
                    }
                }
            }

            if (ph !== 'paused') {
                for (const pt of g.particles) { pt.x += pt.vx * dtF; pt.y += pt.vy * dtF; pt.vy += 0.12 * dtF; pt.life -= dtF }
                g.particles = g.particles.filter((p) => p.life > 0)
                for (const p of g.popups) { p.y -= 0.6 * dtF; p.life -= dtF }
                g.popups = g.popups.filter((p) => p.life > 0)
            }
            if (g.shake > 0.2) g.shake *= Math.pow(0.88, dtF); else g.shake = 0
            if (g.flash > 0) g.flash = Math.max(0, g.flash - dtF * 0.03)

            /* draw */
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            if (g.shake > 0 && !reduced) ctx.translate(rand(-g.shake, g.shake) * 0.5, rand(-g.shake, g.shake) * 0.35)
            const grad = ctx.createLinearGradient(0, 0, 0, H)
            grad.addColorStop(0, '#fdfaf2')
            grad.addColorStop(1, PAPER_2)
            ctx.fillStyle = grad
            ctx.fillRect(-20, -20, W + 40, H + 40)
            ctx.strokeStyle = 'rgba(23,21,15,0.5)'
            ctx.lineWidth = 3
            ctx.strokeRect(14, 14, W - 28, H - 28)
            /* bricks */
            for (const br of g.bricks) {
                if (!br.alive) continue
                ctx.beginPath()
                ctx.roundRect(br.x, br.y, br.w, br.h, 4)
                ctx.fillStyle = br.color
                ctx.fill()
                ctx.strokeStyle = INK
                ctx.lineWidth = 1.6
                ctx.stroke()
                ctx.fillStyle = 'rgba(246,241,231,0.75)'
                ctx.beginPath()
                ctx.arc(br.x + 8, br.y + 7, 2, 0, Math.PI * 2)
                ctx.arc(br.x + br.w - 8, br.y + 7, 2, 0, Math.PI * 2)
                ctx.arc(br.x + 8, br.y + br.h - 7, 2, 0, Math.PI * 2)
                ctx.arc(br.x + br.w - 8, br.y + br.h - 7, 2, 0, Math.PI * 2)
                ctx.fill()
            }
            /* paddle */
            ctx.beginPath()
            ctx.roundRect(g.paddleX - PADDLE_W / 2, PADDLE_Y, PADDLE_W, 14, 7)
            ctx.fillStyle = INK
            ctx.fill()
            ctx.beginPath()
            ctx.roundRect(g.paddleX - PADDLE_W / 2, PADDLE_Y, PADDLE_W, 6, 3)
            ctx.fillStyle = ACCENT
            ctx.fill()
            /* ball */
            ctx.beginPath()
            ctx.arc(g.ball.x, g.ball.y, 8, 0, Math.PI * 2)
            ctx.fillStyle = PAPER_CARD
            ctx.fill()
            ctx.lineWidth = 2
            ctx.strokeStyle = INK
            ctx.stroke()
            ctx.fillStyle = ACCENT
            ctx.beginPath()
            ctx.arc(g.ball.x + 2, g.ball.y - 2, 2.6, 0, Math.PI * 2)
            ctx.fill()
            /* stuck hint */
            if (ph === 'playing' && g.ball.stuck) {
                ctx.font = '500 13px "JetBrains Mono", monospace'
                ctx.textAlign = 'center'
                ctx.fillStyle = 'rgba(23,21,15,0.6)'
                ctx.fillText('click / space to launch', W / 2, PADDLE_Y - 34)
            }
            for (const pt of g.particles) {
                ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1)
                ctx.fillStyle = pt.color
                ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill()
            }
            ctx.globalAlpha = 1
            ctx.font = '700 17px "JetBrains Mono", monospace'
            ctx.textAlign = 'center'
            for (const p of g.popups) {
                ctx.globalAlpha = clamp(p.life / 50, 0, 1)
                ctx.fillStyle = ACCENT_DARK
                ctx.fillText(p.text, p.x, p.y)
            }
            ctx.globalAlpha = 1
            if (g.flash > 0 && !reduced) {
                ctx.fillStyle = `rgba(228,87,46,${g.flash * 0.3})`
                ctx.fillRect(-20, -20, W + 40, H + 40)
            }

            rafRef.current = requestAnimationFrame(loop)
        }
        rafRef.current = requestAnimationFrame(loop)
        return () => cancelAnimationFrame(rafRef.current)
    }, [burst, sfxBrick, sfxPaddle, sfxLose, sfxLevel, finish])

    useEffect(() => {
        const onKey = (e) => {
            const code = e.code
            const inFrame = frameRef.current?.contains(document.activeElement)
            if (code === 'ArrowLeft' || code === 'KeyA') keysRef.current.left = true
            if (code === 'ArrowRight' || code === 'KeyD') keysRef.current.right = true
            if (phaseRef.current === 'playing') {
                if (code === 'ArrowLeft' || code === 'ArrowRight') e.preventDefault()
                if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') { e.preventDefault(); launch() }
                else if (code === 'KeyP' || code === 'Escape') togglePause()
            } else if (inFrame) {
                if (code === 'Space' || code === 'Enter') {
                    e.preventDefault()
                    if (phaseRef.current === 'idle' || phaseRef.current === 'over') startGame()
                    else if (phaseRef.current === 'paused') togglePause()
                    else launch()
                } else if (code === 'KeyP' && phaseRef.current === 'paused') togglePause()
            }
        }
        const onKeyUp = (e) => {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = false
            if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = false
        }
        window.addEventListener('keydown', onKey)
        window.addEventListener('keyup', onKeyUp)
        const onVis = () => { if (document.hidden && phaseRef.current === 'playing') setPhaseBoth('paused') }
        document.addEventListener('visibilitychange', onVis)
        return () => {
            window.removeEventListener('keydown', onKey)
            window.removeEventListener('keyup', onKeyUp)
            document.removeEventListener('visibilitychange', onVis)
        }
    }, [launch, startGame, togglePause, setPhaseBoth])

    const movePaddle = (clientX) => {
        const canvas = canvasRef.current
        if (!canvas || phaseRef.current !== 'playing') return
        const rect = canvas.getBoundingClientRect()
        const lx = (clientX - rect.left) * (W / rect.width)
        worldRef.current.paddleX = clamp(lx, PADDLE_W / 2 + 8, W - PADDLE_W / 2 - 8)
    }

    const onFramePointerDown = (e) => {
        if (e.target.closest('button')) return
        if (phaseRef.current === 'playing') { movePaddle(e.clientX); launch() }
        else if (phaseRef.current === 'idle') startGame()
    }
    /* Click fallback: some browsers/webviews and assistive clicks deliver
       click without pointerdown — launching must work either way. */
    const onFrameClick = (e) => {
        if (e.target.closest('button')) return
        if (phaseRef.current === 'playing') { movePaddle(e.clientX); launch() }
        else if (phaseRef.current === 'idle') startGame()
    }
    const onFramePointerMove = (e) => {
        if (phaseRef.current !== 'playing') return
        if (e.pointerType === 'mouse' || e.buttons > 0) movePaddle(e.clientX)
    }

    const toggleSound = () => {
        const next = !soundOn
        setSoundOn(next)
        soundRef.current = next
    }

    const mainLabel = phase === 'idle' ? 'Start smashing' : phase === 'playing' ? 'Pause' : phase === 'paused' ? 'Resume' : 'Play again'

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
                    <span className="game-hud-label">Level</span>
                    <span className="game-hud-value">{level}</span>
                </div>
                <div className="game-hud-item">
                    <span className="game-hud-label">Lives</span>
                    <span className="game-hud-value game-pages">{'♥'.repeat(Math.max(lives, 0)) || '—'}</span>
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
                aria-label="Brick Breaker game. Move the paddle with mouse, touch, or arrow keys. Click to launch."
                onPointerDown={onFramePointerDown}
                onPointerMove={onFramePointerMove}
                onClick={onFrameClick}
            >
                <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />
                {phase === 'idle' && (
                    <div className="game-overlay">
                        <p className="game-overlay-eyebrow">Mouse / touch / ← → to move · click to launch</p>
                        <h3 className="game-overlay-title">Smash responsibly</h3>
                        <p className="game-overlay-text">Bounce the ball, break every ink brick. Three lives — spend them wisely.</p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                            Start smashing →
                        </button>
                    </div>
                )}
                {phase === 'paused' && (
                    <div className="game-overlay">
                        <h3 className="game-overlay-title">Paused</h3>
                        <p className="game-overlay-text">The ball is holding very still mid-air.</p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={togglePause}>
                            Resume →
                        </button>
                    </div>
                )}
                {phase === 'over' && (
                    <div className="game-overlay">
                        <p className="game-overlay-eyebrow">{isNewBest ? '★ New best score!' : 'Out of lives'}</p>
                        <h3 className="game-overlay-title">Game over</h3>
                        <p className="game-overlay-text">Score <strong>{score}</strong> · Best <strong>{best}</strong> · Reached level <strong>{level}</strong></p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                            Smash again →
                        </button>
                    </div>
                )}
            </div>

            <p className="game-hint">
                <span>Mouse / touch / <kbd>←</kbd><kbd>→</kbd> — paddle</span>
                <span>Click / <kbd>Space</kbd> — launch</span>
                <span><kbd>P</kbd> — pause</span>
                <span>Bricks +10 · Level clear +100</span>
            </p>
        </div>
    )
}
