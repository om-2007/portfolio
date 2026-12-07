import { useEffect, useRef, useState, useCallback } from 'react'
import { makeTone, rand, clamp, readBest, writeBest } from './sound'
import FullscreenButton from './FullscreenButton'
import { drawHopeHead, INK, PAPER_2, ACCENT, GOLD } from './hopeDraw'

/* Whack-a-Hope — bonk popping Hopes for 30 seconds. Keys 1–9 work too. */

const W = 960
const H = 480
const BEST_KEY = 'whack-hope-best'
const DURATION = 30000
const HOLES = []
for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
        HOLES.push({ x: 230 + c * 250, y: 128 + r * 118 })
    }
}

function freshWorld() {
    return {
        holes: HOLES.map(() => ({ type: 'empty', t0: 0, bonkedAt: null })),
        spawnIn: 350,
        elapsed: 0,
        score: 0,
        combo: 0,
        particles: [],
        popups: [],
        shake: 0,
        flash: 0,
        t: 0,
    }
}

function drawHole(ctx, hole, front) {
    const { x, y } = hole
    ctx.beginPath()
    ctx.ellipse(x, y, 88, 26, 0, 0, Math.PI * 2)
    if (front) {
        ctx.fillStyle = '#e3d6b5'
        ctx.fill()
        ctx.lineWidth = 2
        ctx.strokeStyle = INK
        ctx.stroke()
    } else {
        ctx.fillStyle = '#17150f'
        ctx.fill()
    }
}

function drawFrontMound(ctx, hole) {
    const { x, y } = hole
    ctx.beginPath()
    ctx.ellipse(x, y, 88, 26, 0, 0, Math.PI)
    ctx.closePath()
    ctx.fillStyle = '#e3d6b5'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = INK
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(x, y, 68, 17, 0, 0, Math.PI)
    ctx.closePath()
    ctx.fillStyle = INK
    ctx.fill()
}

export default function WhackHope() {
    const canvasRef = useRef(null)
    const frameRef = useRef(null)
    const worldRef = useRef(freshWorld())
    const rafRef = useRef(null)
    const audioRef = useRef(null)
    const phaseRef = useRef('idle')
    const soundRef = useRef(true)

    const [phase, setPhase] = useState('idle')
    const [score, setScore] = useState(0)
    const [combo, setCombo] = useState(0)
    const [timeLeft, setTimeLeft] = useState(30)
    const [soundOn, setSoundOn] = useState(true)
    const [isNewBest, setIsNewBest] = useState(false)
    const [best, setBest] = useState(() => readBest(BEST_KEY))

    const tone = useCallback(makeTone(audioRef, soundRef), [])
    const sfxBonk = useCallback((gold) => {
        if (gold) { tone(880, 880, 0.07, 'sine', 0.05); tone(1174, 1174, 0.07, 'sine', 0.045, 0.06); tone(1568, 1568, 0.12, 'sine', 0.045, 0.12) }
        else tone(660, 1040, 0.08, 'sine', 0.055)
    }, [tone])
    const sfxMiss = useCallback(() => tone(190, 130, 0.06, 'triangle', 0.02), [tone])
    const sfxEnd = useCallback(() => { tone(659, 659, 0.12, 'square', 0.03); tone(988, 988, 0.18, 'square', 0.03, 0.12) }, [tone])

    const setPhaseBoth = useCallback((p) => { phaseRef.current = p; setPhase(p) }, [])

    const burst = useCallback((x, y, n, color) => {
        const g = worldRef.current
        for (let i = 0; i < n; i++) {
            const a = rand(0, Math.PI * 2)
            g.particles.push({ x, y, vx: Math.cos(a) * rand(1, 3), vy: Math.sin(a) * rand(1, 3) - 1, r: rand(1.8, 3.6), life: rand(20, 40), maxLife: 40, color })
        }
    }, [])

    const startGame = useCallback(() => {
        worldRef.current = freshWorld()
        setScore(0)
        setCombo(0)
        setTimeLeft(30)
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
        sfxEnd()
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
    }, [sfxEnd, setPhaseBoth])

    const bonkAt = useCallback((lx, ly) => {
        const g = worldRef.current
        if (phaseRef.current !== 'playing') return
        let bestIdx = -1
        let bestDist = Infinity
        HOLES.forEach((hole, i) => {
            const dx = (lx - hole.x) / 105
            const dy = (ly - hole.y) / 62
            const d = dx * dx + dy * dy
            if (d < bestDist) { bestDist = d; bestIdx = i }
        })
        const holeState = g.holes[bestIdx]
        const hole = HOLES[bestIdx]
        const up = holeState.type !== 'empty' && !holeState.bonkedAt
        if (up && bestDist <= 1.3) {
            const gold = holeState.type === 'gold'
            const pts = gold ? 50 : 10
            g.score += pts
            g.combo += 1
            setScore(g.score)
            setCombo(g.combo)
            holeState.bonkedAt = g.elapsed
            g.popups.push({ x: hole.x, y: hole.y - 74, text: `+${pts}`, life: 45 })
            if (g.combo % 5 === 0) {
                g.score += 5
                setScore(g.score)
                g.popups.push({ x: hole.x, y: hole.y - 104, text: 'COMBO +5', life: 55 })
            }
            burst(hole.x, hole.y - 30, gold ? 16 : 9, gold ? GOLD : ACCENT)
            sfxBonk(gold)
        } else {
            g.combo = 0
            setCombo(0)
            burst(lx, ly, 4, 'rgba(23,21,15,0.4)')
            sfxMiss()
        }
    }, [burst, sfxBonk, sfxMiss])

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        canvas.width = W * dpr
        canvas.height = H * dpr
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        let last = performance.now()
        let hudTick = 0

        const loop = (now) => {
            const dtMs = Math.min(now - last, 50)
            last = now
            const dtF = clamp(dtMs / 16.667, 0, 2)
            const g = worldRef.current
            const ph = phaseRef.current
            g.t += dtF * 0.05

            if (ph === 'playing') {
                g.elapsed += dtMs
                const progress = g.elapsed / DURATION

                /* spawn */
                g.spawnIn -= dtMs
                if (g.spawnIn <= 0) {
                    const free = g.holes.map((h, i) => (h.type === 'empty' ? i : -1)).filter((i) => i >= 0)
                    if (free.length) {
                        const idx = free[Math.floor(rand(0, free.length))]
                        const gold = Math.random() < 0.12
                        g.holes[idx] = {
                            type: gold ? 'gold' : 'normal',
                            t0: g.elapsed,
                            bonkedAt: null,
                            upDur: rand(700, 980) * (1 - progress * 0.3),
                        }
                    }
                    g.spawnIn = (950 - progress * 340) * rand(0.75, 1.15)
                }

                /* expiries */
                g.holes.forEach((h, i) => {
                    if (h.type !== 'empty' && !h.bonkedAt && g.elapsed - h.t0 > h.upDur) {
                        g.holes[i] = { type: 'empty', t0: 0, bonkedAt: null }
                        if (g.combo > 0) { g.combo = 0; setCombo(0) }
                    }
                    if (h.bonkedAt && g.elapsed - h.bonkedAt > 220) {
                        g.holes[i] = { type: 'empty', t0: 0, bonkedAt: null }
                    }
                })

                hudTick += dtMs
                if (hudTick > 120) {
                    hudTick = 0
                    setTimeLeft(Math.max(0, Math.ceil((DURATION - g.elapsed) / 1000)))
                }

                if (g.elapsed >= DURATION) finish()
            }

            if (ph !== 'paused') {
                for (const pt of g.particles) { pt.x += pt.vx * dtF; pt.y += pt.vy * dtF; pt.vy += 0.12 * dtF; pt.life -= dtF }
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
            grad.addColorStop(1, PAPER_2)
            ctx.fillStyle = grad
            ctx.fillRect(-20, -20, W + 40, H + 40)
            ctx.fillStyle = ACCENT
            ctx.beginPath(); ctx.arc(852, 58, 26, 0, Math.PI * 2); ctx.fill()
            ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke()
            ctx.fillStyle = 'rgba(255,253,247,0.85)'
            for (const cx of [150, 430, 700]) {
                ctx.beginPath()
                ctx.ellipse(cx + Math.sin(g.t * 0.4 + cx) * 6, 52, 30, 10, 0, 0, Math.PI * 2)
                ctx.fill()
            }
            /* ground */
            ctx.fillStyle = '#e3d6b5'
            ctx.fillRect(-20, 428, W + 40, 72)
            ctx.fillStyle = INK
            ctx.fillRect(-20, 428, W + 40, 3)

            const demoPop = (i) => 0.65 + Math.sin(g.t * 2 + i * 1.7) * 0.35

            HOLES.forEach((hole, i) => {
                drawHole(ctx, hole, false)
                const st = g.holes[i]
                let pop = 0
                let squash = 0
                let golden = false
                let expression = 'happy'
                if (ph === 'idle') {
                    if (i === 1 || i === 3 || i === 5) pop = demoPop(i)
                } else if (st.type !== 'empty') {
                    golden = st.type === 'gold'
                    expression = golden ? 'excited' : 'happy'
                    const age = g.elapsed - st.t0
                    if (st.bonkedAt) {
                        pop = 1
                        squash = clamp((g.elapsed - st.bonkedAt) / 160, 0, 1)
                        expression = 'sleepy'
                    } else {
                        pop = clamp(age / 130, 0, 1)
                        const remain = st.upDur - age
                        if (remain < 140) pop = Math.min(pop, clamp(remain / 140, 0, 1))
                    }
                }
                if (pop > 0.01) {
                    const headY = hole.y - 26 - (1 - pop) * 34
                    drawHopeHead(ctx, hole.x, headY, { size: golden ? 86 : 78, pop: 1, golden, expression, squash })
                }
                drawFrontMound(ctx, hole)
            })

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
    }, [finish])

    useEffect(() => {
        const onKey = (e) => {
            const code = e.code
            const inFrame = frameRef.current?.contains(document.activeElement)
            if (phaseRef.current === 'playing') {
                if (/^Digit[1-9]$/.test(code)) {
                    const n = Number(code.slice(5)) - 1
                    const hole = HOLES[n]
                    if (hole) bonkAt(hole.x, hole.y - 20)
                } else if (code === 'KeyP' || code === 'Escape') togglePause()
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
    }, [bonkAt, startGame, togglePause, setPhaseBoth])

    const onFramePointerDown = (e) => {
        if (e.target.closest('button')) return
        if (phaseRef.current === 'idle') { startGame(); return }
        if (phaseRef.current !== 'playing') return
        const rect = canvasRef.current.getBoundingClientRect()
        const lx = (e.clientX - rect.left) * (W / rect.width)
        const ly = (e.clientY - rect.top) * (H / rect.height)
        bonkAt(lx, ly)
    }

    const toggleSound = () => {
        const next = !soundOn
        setSoundOn(next)
        soundRef.current = next
    }

    const mainLabel = phase === 'idle' ? 'Start bonking' : phase === 'playing' ? 'Pause' : phase === 'paused' ? 'Resume' : 'Play again'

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
                    <span className="game-hud-label">Time</span>
                    <span className={`game-hud-value${timeLeft <= 5 && phase === 'playing' ? ' game-time-low' : ''}`}>{timeLeft}s</span>
                </div>
                <div className="game-hud-item">
                    <span className="game-hud-label">Combo</span>
                    <span className="game-hud-value game-pages">×{combo}</span>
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
                aria-label="Whack-a-Hope game. Click or tap a popping Hope, or press number keys 1 to 9."
                onPointerDown={onFramePointerDown}
            >
                <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />
                {phase === 'idle' && (
                    <div className="game-overlay">
                        <p className="game-overlay-eyebrow">Click / tap / keys 1–9 · 30 seconds</p>
                        <h3 className="game-overlay-title">Bonk responsibly</h3>
                        <p className="game-overlay-text">Hopes are popping up everywhere. Golden ones are worth 50 — but they’re quick.</p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                            Start bonking →
                        </button>
                    </div>
                )}
                {phase === 'paused' && (
                    <div className="game-overlay">
                        <h3 className="game-overlay-title">Paused</h3>
                        <p className="game-overlay-text">The Hopes are holding their breath.</p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={togglePause}>
                            Resume →
                        </button>
                    </div>
                )}
                {phase === 'over' && (
                    <div className="game-overlay">
                        <p className="game-overlay-eyebrow">{isNewBest ? '★ New best score!' : 'Time’s up'}</p>
                        <h3 className="game-overlay-title">Game over</h3>
                        <p className="game-overlay-text">Score <strong>{score}</strong> · Best <strong>{best}</strong></p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                            Bonk again →
                        </button>
                    </div>
                )}
            </div>

            <p className="game-hint">
                <span>Click / tap a Hope — bonk</span>
                <span><kbd>1</kbd>–<kbd>9</kbd> — bonk by number</span>
                <span><kbd>P</kbd> — pause</span>
                <span>Golden Hope +50 · 5-combo +5</span>
            </p>
        </div>
    )
}
