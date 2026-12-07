import { useEffect, useRef, useState, useCallback } from 'react'
import { makeTone, rand, clamp, readBest, writeBest } from './sound'
import FullscreenButton from './FullscreenButton'
import { drawHopeFigure, INK, PAPER_2, ACCENT } from './hopeDraw'

/* Flappy Hope — one-button flap through ink pillars. */

const W = 960
const H = 480
const GY = 424
const PX = 205
const BEST_KEY = 'flappy-hope-best'

function freshWorld() {
    return {
        y: 210,
        vy: 0,
        tilt: 0,
        wing: 0,
        pillars: [],
        particles: [],
        popups: [],
        clouds: Array.from({ length: 6 }, () => ({ x: rand(-60, W), y: rand(20, 130), s: rand(0.7, 1.4), v: rand(0.15, 0.35) })),
        buildings: (() => {
            const arr = []
            let x = -30
            while (x < W + 120) {
                const w = rand(50, 100)
                arr.push({ x, w, h: rand(45, 120) })
                x += w + rand(8, 28)
            }
            return arr
        })(),
        dist: 0,
        nextSpawn: 420,
        shake: 0,
        flash: 0,
        score: 0,
        t: 0,
    }
}

function drawPillar(ctx, p, gapH) {
    const topH = p.gapY - gapH / 2
    const botY = p.gapY + gapH / 2
    const body = (y, h) => {
        if (h <= 0) return
        ctx.fillStyle = '#221f19'
        ctx.fillRect(p.x, y, p.w, h)
        ctx.strokeStyle = INK
        ctx.lineWidth = 2
        ctx.strokeRect(p.x, y, p.w, h)
    }
    body(-6, topH + 6)
    body(botY, GY - botY + 6)
    /* orange caps at the gap edge */
    ctx.fillStyle = ACCENT
    ctx.fillRect(p.x - 3, topH - 14, p.w + 6, 14)
    ctx.fillRect(p.x - 3, botY, p.w + 6, 14)
    ctx.strokeStyle = INK
    ctx.lineWidth = 2
    ctx.strokeRect(p.x - 3, topH - 14, p.w + 6, 14)
    ctx.strokeRect(p.x - 3, botY, p.w + 6, 14)
}

export default function FlappyHope() {
    const canvasRef = useRef(null)
    const frameRef = useRef(null)
    const worldRef = useRef(freshWorld())
    const rafRef = useRef(null)
    const audioRef = useRef(null)
    const phaseRef = useRef('idle')
    const soundRef = useRef(true)

    const [phase, setPhase] = useState('idle')
    const [score, setScore] = useState(0)
    const [soundOn, setSoundOn] = useState(true)
    const [isNewBest, setIsNewBest] = useState(false)
    const [best, setBest] = useState(() => readBest(BEST_KEY))

    const tone = useCallback(makeTone(audioRef, soundRef), [])
    const sfxFlap = useCallback(() => tone(520, 820, 0.08, 'square', 0.028), [tone])
    const sfxPoint = useCallback(() => { tone(990, 990, 0.07, 'sine', 0.045); tone(1318, 1318, 0.09, 'sine', 0.04, 0.06) }, [tone])
    const sfxCrash = useCallback(() => tone(240, 55, 0.32, 'sawtooth', 0.07), [tone])

    const setPhaseBoth = useCallback((p) => { phaseRef.current = p; setPhase(p) }, [])

    const burst = useCallback((x, y, n, color, speed = 3) => {
        const g = worldRef.current
        for (let i = 0; i < n; i++) {
            g.particles.push({ x, y, vx: rand(-speed, speed), vy: rand(-2.5, 1), r: rand(1.8, 3.8), life: rand(22, 42), maxLife: 42, color })
        }
    }, [])

    const flap = useCallback(() => {
        const g = worldRef.current
        if (phaseRef.current !== 'playing') return
        g.vy = -8.1
        g.wing += 2.2
        burst(PX - 14, g.y + 16, 4, 'rgba(23,21,15,0.45)', 1.4)
        sfxFlap()
    }, [burst, sfxFlap])

    const startGame = useCallback(() => {
        worldRef.current = freshWorld()
        setScore(0)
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
        burst(PX, g.y, 26, ACCENT, 3.6)
        burst(PX, g.y, 14, INK, 2.6)
        sfxCrash()
        const finalScore = g.score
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
                const speed = Math.min(6.4, 4.3 + g.score * 0.035)
                const s = speed * dtF
                g.dist += s
                g.vy = clamp(g.vy + 0.42 * dtF, -12, 12)
                g.y += g.vy * dtF
                if (g.y < 26) { g.y = 26; g.vy = Math.max(g.vy, 0) }
                const targetTilt = clamp(g.vy * 0.045, -0.38, 0.62)
                g.tilt += (targetTilt - g.tilt) * 0.2
                g.wing += dtF * 0.35

                g.nextSpawn -= s
                if (g.nextSpawn <= 0) {
                    const gapH = Math.max(148, 182 - g.score * 0.8)
                    g.pillars.push({ x: W + 40, w: 86, gapY: rand(120, GY - 120), gapH, scored: false })
                    g.nextSpawn = 315
                }
                for (const p of g.pillars) {
                    p.x -= s
                    if (!p.scored && p.x + p.w < PX - 22) {
                        p.scored = true
                        g.score += 1
                        setScore(g.score)
                        g.popups.push({ x: PX + 34, y: g.y - 30, text: '+1', life: 45 })
                        sfxPoint()
                    }
                }
                g.pillars = g.pillars.filter((p) => p.x + p.w > -20)

                /* collisions */
                const r = 21
                if (g.y + r >= GY) { g.y = GY - r; crash() }
                if (phaseRef.current === 'playing') {
                    for (const p of g.pillars) {
                        const inX = PX + r - 4 > p.x && PX - r + 4 < p.x + p.w
                        const top = p.gapY - p.gapH / 2
                        const bot = p.gapY + p.gapH / 2
                        if (inX && (g.y - r < top || g.y + r > bot)) { crash(); break }
                    }
                }

                for (const b of g.buildings) { b.x -= s * 0.3; if (b.x + b.w < -30) { b.x = W + 10; b.h = rand(45, 120) } }
                for (const c of g.clouds) { c.x -= (c.v + speed * 0.05) * dtF; if (c.x < -100) c.x = W + 60 }
            } else if (ph === 'idle') {
                g.y = 210 + Math.sin(g.t * 2.2) * 10
                g.tilt = Math.sin(g.t * 2.2 + 0.6) * 0.08
                g.wing += dtF * 0.5
                for (const c of g.clouds) { c.x -= c.v * dtF * 0.5; if (c.x < -100) c.x = W + 60 }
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
            const grad = ctx.createLinearGradient(0, 0, 0, GY)
            grad.addColorStop(0, '#fdfaf2')
            grad.addColorStop(1, PAPER_2)
            ctx.fillStyle = grad
            ctx.fillRect(-20, -20, W + 40, H + 40)
            ctx.fillStyle = ACCENT
            ctx.beginPath(); ctx.arc(826, 64, 28, 0, Math.PI * 2); ctx.fill()
            ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke()
            ctx.fillStyle = 'rgba(255,253,247,0.85)'
            for (const c of g.clouds) {
                ctx.beginPath()
                ctx.ellipse(c.x, c.y, 34 * c.s, 11 * c.s, 0, 0, Math.PI * 2)
                ctx.ellipse(c.x - 22 * c.s, c.y + 4 * c.s, 22 * c.s, 8 * c.s, 0, 0, Math.PI * 2)
                ctx.fill()
            }
            ctx.fillStyle = '#e7dcc0'
            for (const b of g.buildings) ctx.fillRect(b.x, GY - b.h, b.w, b.h)
            for (const p of g.pillars) drawPillar(ctx, p, p.gapH)
            /* ground */
            ctx.fillStyle = PAPER_2
            ctx.fillRect(-20, GY, W + 40, H - GY + 20)
            ctx.fillStyle = INK
            ctx.fillRect(-20, GY, W + 40, 3)
            ctx.fillStyle = 'rgba(23,21,15,0.35)'
            const dashOff = g.dist % 46
            for (let x = -dashOff; x < W; x += 46) ctx.fillRect(x, GY + 18, 20, 3)
            /* shadow */
            const airH = clamp((GY - g.y) / 260, 0, 1)
            ctx.fillStyle = `rgba(23,21,15,${0.2 - airH * 0.1})`
            ctx.beginPath(); ctx.ellipse(PX, GY + 8, 18 - airH * 6, 4, 0, 0, Math.PI * 2); ctx.fill()
            /* player shadow of bank */
            drawHopeFigure(ctx, PX, g.y + 24, { scale: 0.62, tilt: g.tilt, wingPhase: g.wing, flying: true })
            /* particles */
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
                ctx.fillStyle = '#bc3f12'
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
    }, [crash, burst, sfxPoint, tone])

    useEffect(() => {
        const onKey = (e) => {
            const code = e.code
            const inFrame = frameRef.current?.contains(document.activeElement)
            if (phaseRef.current === 'playing') {
                if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') { e.preventDefault(); flap() }
                else if (code === 'KeyP' || code === 'Escape') togglePause()
            } else if (inFrame) {
                if (code === 'Space' || code === 'Enter' || code === 'ArrowUp' || code === 'KeyW') {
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
    }, [flap, startGame, togglePause, setPhaseBoth])

    const onFramePointerDown = (e) => {
        if (e.target.closest('button')) return
        if (phaseRef.current === 'playing') flap()
        else if (phaseRef.current === 'idle') startGame()
    }

    const toggleSound = () => {
        const next = !soundOn
        setSoundOn(next)
        soundRef.current = next
    }

    const mainLabel = phase === 'idle' ? 'Start flying' : phase === 'playing' ? 'Pause' : phase === 'paused' ? 'Resume' : 'Play again'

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
                aria-label="Flappy Hope game. Press Space, W or the up arrow, or tap, to flap."
                onPointerDown={onFramePointerDown}
                onClick={onFramePointerDown}
            >
                <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />
                {phase === 'idle' && (
                    <div className="game-overlay">
                        <p className="game-overlay-eyebrow">Tap, click or press Space to flap</p>
                        <h3 className="game-overlay-title">Ready to fly?</h3>
                        <p className="game-overlay-text">Thread Hope between the ink pillars. One tap, one flap — don’t kiss the ground.</p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                            Start flying →
                        </button>
                    </div>
                )}
                {phase === 'paused' && (
                    <div className="game-overlay">
                        <h3 className="game-overlay-title">Paused</h3>
                        <p className="game-overlay-text">Hope is hovering, very professionally.</p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={togglePause}>
                            Resume →
                        </button>
                    </div>
                )}
                {phase === 'over' && (
                    <div className="game-overlay">
                        <p className="game-overlay-eyebrow">{isNewBest ? '★ New best score!' : 'Hope face-planted'}</p>
                        <h3 className="game-overlay-title">Game over</h3>
                        <p className="game-overlay-text">Score <strong>{score}</strong> · Best <strong>{best}</strong></p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                            Fly again →
                        </button>
                    </div>
                )}
            </div>

            <p className="game-hint">
                <span><kbd>Space</kbd> / <kbd>↑</kbd> / <kbd>W</kbd> or tap — flap</span>
                <span><kbd>P</kbd> — pause</span>
                <span>Thread the pillars · Don’t kiss the ground</span>
            </p>
        </div>
    )
}
