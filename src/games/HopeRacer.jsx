import { useEffect, useRef, useState, useCallback } from 'react'
import { makeTone, rand, clamp, readBest, writeBest } from './sound'
import FullscreenButton from './FullscreenButton'
import { INK, PAPER, PAPER_CARD, PAPER_2, ACCENT, ACCENT_DARK } from './hopeDraw'

/* Hope Racer — vertical endless driver. Dodge traffic, grab pages, near-miss bonuses. */

const W = 960
const H = 480
const ROAD_X = 250
const ROAD_W = 460
const LANES = [ROAD_X + 92, ROAD_X + ROAD_W / 2, ROAD_X + ROAD_W - 92]
const CAR_Y = 368
const BEST_KEY = 'hope-racer-best'
const CAR_COLORS = ['#221f19', '#3a362e', ACCENT_DARK, '#17150f']

function freshWorld() {
    return {
        x: W / 2,
        vx: 0,
        tilt: 0,
        speed: 5,
        dist: 0,
        pages: 0,
        nearMiss: 0,
        traffic: [],
        pickups: [],
        particles: [],
        popups: [],
        trees: Array.from({ length: 14 }, (_, i) => ({
            side: i % 2 === 0 ? 0 : 1,
            y: rand(0, H),
            x: rand(18, 210),
            s: rand(0.8, 1.5),
        })),
        nextCar: 700,
        nextPickup: 500,
        shake: 0,
        flash: 0,
        t: 0,
    }
}

function drawCar(ctx, x, y, w, h, color, isPlayer, tilt) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(tilt)
    /* shadow */
    ctx.fillStyle = 'rgba(23,21,15,0.25)'
    ctx.beginPath()
    ctx.ellipse(3, h / 2 + 3, w * 0.55, 7, 0, 0, Math.PI * 2)
    ctx.fill()
    /* wheels */
    ctx.fillStyle = '#100e0a'
    for (const [wx, wy] of [[-w / 2 - 3, -h * 0.3], [w / 2 - 4, -h * 0.3], [-w / 2 - 3, h * 0.22], [w / 2 - 4, h * 0.22]]) {
        ctx.beginPath()
        ctx.roundRect(wx, wy, 8, 16, 3)
        ctx.fill()
    }
    /* body */
    ctx.beginPath()
    ctx.roundRect(-w / 2, -h / 2, w, h, 12)
    ctx.fillStyle = color
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = INK
    ctx.stroke()
    /* racing stripe */
    ctx.fillStyle = isPlayer ? ACCENT : 'rgba(246,241,231,0.85)'
    ctx.fillRect(-4, -h / 2 + 4, 8, h - 8)
    /* windshield + cabin */
    ctx.beginPath()
    ctx.roundRect(-w * 0.36, -h * 0.3, w * 0.72, h * 0.34, 6)
    ctx.fillStyle = '#d9e2e2'
    ctx.fill()
    ctx.lineWidth = 1.6
    ctx.strokeStyle = INK
    ctx.stroke()
    ctx.beginPath()
    ctx.roundRect(-w * 0.36, h * 0.1, w * 0.72, h * 0.24, 6)
    ctx.fillStyle = 'rgba(246,241,231,0.85)'
    ctx.fill()
    ctx.stroke()
    if (isPlayer) {
        /* Hope peeking out */
        ctx.beginPath()
        ctx.arc(0, -h * 0.14, 11, 0, Math.PI * 2)
        ctx.fillStyle = PAPER_CARD
        ctx.fill()
        ctx.lineWidth = 1.8
        ctx.strokeStyle = INK
        ctx.stroke()
        ctx.beginPath()
        ctx.roundRect(-7, -h * 0.14 - 6, 14, 11, 4)
        ctx.fillStyle = INK
        ctx.fill()
        ctx.fillStyle = PAPER
        ctx.beginPath()
        ctx.arc(-3.4, -h * 0.14, 1.5, 0, Math.PI * 2)
        ctx.arc(3.4, -h * 0.14, 1.5, 0, Math.PI * 2)
        ctx.fill()
        /* headlights */
        ctx.fillStyle = '#ffd166'
        ctx.beginPath()
        ctx.arc(-w * 0.32, -h / 2 + 5, 4, 0, Math.PI * 2)
        ctx.arc(w * 0.32, -h / 2 + 5, 4, 0, Math.PI * 2)
        ctx.fill()
    } else {
        /* brake lights (rear, facing player) */
        ctx.fillStyle = ACCENT
        ctx.beginPath()
        ctx.arc(-w * 0.32, h / 2 - 5, 4, 0, Math.PI * 2)
        ctx.arc(w * 0.32, h / 2 - 5, 4, 0, Math.PI * 2)
        ctx.fill()
    }
    ctx.restore()
}

function drawPagePickup(ctx, x, y, t, phase) {
    ctx.save()
    ctx.translate(x, y + Math.sin(t * 0.09 + phase) * 3)
    ctx.rotate(Math.sin(t * 0.07 + phase) * 0.25)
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

export default function HopeRacer() {
    const canvasRef = useRef(null)
    const frameRef = useRef(null)
    const worldRef = useRef(freshWorld())
    const rafRef = useRef(null)
    const audioRef = useRef(null)
    const phaseRef = useRef('idle')
    const soundRef = useRef(true)
    const keysRef = useRef({ left: false, right: false })
    const dragRef = useRef(null)

    const [phase, setPhase] = useState('idle')
    const [score, setScore] = useState(0)
    const [pages, setPages] = useState(0)
    const [soundOn, setSoundOn] = useState(true)
    const [isNewBest, setIsNewBest] = useState(false)
    const [best, setBest] = useState(() => readBest(BEST_KEY))

    const tone = useCallback(makeTone(audioRef, soundRef), [])
    const sfxCollect = useCallback(() => { tone(880, 880, 0.07, 'sine', 0.045); tone(1318, 1318, 0.09, 'sine', 0.04, 0.06) }, [tone])
    const sfxNear = useCallback(() => tone(500, 1250, 0.14, 'sine', 0.035), [tone])
    const sfxCrash = useCallback(() => { tone(240, 55, 0.32, 'sawtooth', 0.07); tone(140, 40, 0.3, 'square', 0.05, 0.03) }, [tone])

    const setPhaseBoth = useCallback((p) => { phaseRef.current = p; setPhase(p) }, [])

    const burst = useCallback((x, y, n, color, speed = 3) => {
        const g = worldRef.current
        for (let i = 0; i < n; i++) {
            g.particles.push({ x, y, vx: rand(-speed, speed), vy: rand(-speed, speed * 0.7), r: rand(1.8, 3.8), life: rand(20, 42), maxLife: 42, color })
        }
    }, [])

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

    const finish = useCallback(() => {
        const g = worldRef.current
        g.shake = 11
        g.flash = 0.55
        burst(g.x, CAR_Y, 26, ACCENT, 3.6)
        burst(g.x, CAR_Y, 14, INK, 2.6)
        sfxCrash()
        const finalScore = Math.floor(g.dist / 25) + g.pages * 25 + g.nearMiss * 5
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
        let hudTick = 0

        const loop = (now) => {
            const dtMs = Math.min(now - last, 50)
            last = now
            const dtF = clamp(dtMs / 16.667, 0, 2)
            const g = worldRef.current
            const ph = phaseRef.current
            g.t += dtF * 0.05

            if (ph === 'playing') {
                g.speed = Math.min(10.5, 5 + g.dist * 0.00045)
                const s = g.speed * dtF
                g.dist += s

                /* steering */
                if (keysRef.current.left) g.vx -= 0.75 * dtF
                if (keysRef.current.right) g.vx += 0.75 * dtF
                if (dragRef.current !== null) {
                    const target = dragRef.current
                    g.vx += clamp((target - g.x) * 0.03, -1.4, 1.4) * dtF
                }
                g.vx *= Math.pow(0.86, dtF)
                g.vx = clamp(g.vx, -9, 9)
                g.x = clamp(g.x + g.vx * dtF, ROAD_X + 36, ROAD_X + ROAD_W - 36)
                g.tilt += (clamp(g.vx * 0.02, -0.16, 0.16) - g.tilt) * 0.2

                /* exhaust */
                if (Math.random() < 0.35 * dtF) {
                    g.particles.push({ x: g.x + rand(-12, 12), y: CAR_Y + 46, vx: rand(-0.4, 0.4), vy: rand(1, 2.2), r: rand(2, 4), life: rand(14, 26), maxLife: 26, color: 'rgba(23,21,15,0.45)' })
                }

                /* spawns */
                g.nextCar -= s
                if (g.nextCar <= 0) {
                    const lane = Math.floor(rand(0, 3))
                    const ownSpeed = rand(1.8, 3.4)
                    g.traffic.push({ x: LANES[lane], y: -90, ownSpeed, color: CAR_COLORS[Math.floor(rand(0, CAR_COLORS.length))], passed: false })
                    g.nextCar = rand(420, 760) * clamp(5 / g.speed, 0.5, 1) + 180
                }
                g.nextPickup -= s
                if (g.nextPickup <= 0) {
                    const lane = Math.floor(rand(0, 3))
                    for (let i = 0; i < 3; i++) {
                        g.pickups.push({ x: LANES[lane], y: -40 - i * 56, phase: rand(0, Math.PI * 2) })
                    }
                    g.nextPickup = rand(600, 1100)
                }

                /* move traffic + pickups */
                for (const c of g.traffic) c.y += (g.speed - c.ownSpeed) * dtF
                g.traffic = g.traffic.filter((c) => c.y < H + 90)
                for (const p of g.pickups) p.y += s
                g.pickups = g.pickups.filter((p) => p.y < H + 30)

                /* collisions + near misses */
                for (const c of g.traffic) {
                    const hit = Math.abs(c.x - g.x) < 52 && Math.abs(c.y - CAR_Y) < 82
                    if (hit) { finish(); break }
                    if (!c.passed && c.y > CAR_Y + 56) {
                        c.passed = true
                        if (Math.abs(c.x - g.x) < 92 && Math.abs(c.x - g.x) >= 52) {
                            g.nearMiss += 1
                            g.popups.push({ x: g.x, y: CAR_Y - 64, text: 'CLOSE! +5', life: 50 })
                            sfxNear()
                        }
                    }
                }
                if (phaseRef.current === 'playing') {
                    for (let i = g.pickups.length - 1; i >= 0; i--) {
                        const p = g.pickups[i]
                        if (Math.abs(p.x - g.x) < 36 && Math.abs(p.y - CAR_Y) < 52) {
                            g.pickups.splice(i, 1)
                            g.pages += 1
                            setPages(g.pages)
                            g.popups.push({ x: p.x, y: p.y - 18, text: '+25', life: 45 })
                            burst(p.x, p.y, 9, ACCENT, 2.4)
                            sfxCollect()
                        }
                    }
                }

                hudTick += dtMs
                if (hudTick > 150) {
                    hudTick = 0
                    setScore(Math.floor(g.dist / 25) + g.pages * 25 + g.nearMiss * 5)
                }

                /* trees scroll */
                for (const tr of g.trees) {
                    tr.y += s * 0.9
                    if (tr.y > H + 30) {
                        tr.y = -30
                        tr.x = tr.side === 0 ? rand(18, 200) : rand(760, 940)
                    }
                }
            } else if (ph === 'idle') {
                g.runPhase = (g.runPhase || 0) + dtF * 0.3
            }

            if (ph !== 'paused') {
                for (const pt of g.particles) { pt.x += pt.vx * dtF; pt.y += pt.vy * dtF * 0.4; pt.life -= dtF }
                g.particles = g.particles.filter((pt) => pt.life > 0)
                for (const p of g.popups) { p.y -= 0.8 * dtF; p.life -= dtF }
                g.popups = g.popups.filter((p) => p.life > 0)
            }
            if (g.shake > 0.2) g.shake *= Math.pow(0.88, dtF); else g.shake = 0
            if (g.flash > 0) g.flash = Math.max(0, g.flash - dtF * 0.03)

            /* ------- draw ------- */
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            if (g.shake > 0 && !reduced) ctx.translate(rand(-g.shake, g.shake) * 0.5, rand(-g.shake, g.shake) * 0.5)
            /* verges */
            ctx.fillStyle = PAPER_2
            ctx.fillRect(-20, -20, W + 40, H + 40)
            /* trees */
            for (const tr of g.trees) {
                const tx = tr.side === 0 ? tr.x : ROAD_X + ROAD_W + (tr.x - ROAD_X - ROAD_W + 40)
                ctx.fillStyle = INK
                ctx.beginPath(); ctx.arc(tx, tr.y, 11 * tr.s, 0, Math.PI * 2); ctx.fill()
                ctx.fillStyle = ACCENT
                ctx.beginPath(); ctx.arc(tx + 4 * tr.s, tr.y - 3 * tr.s, 2.2 * tr.s, 0, Math.PI * 2); ctx.fill()
            }
            /* road */
            ctx.fillStyle = '#26231d'
            ctx.fillRect(ROAD_X, -10, ROAD_W, H + 20)
            ctx.fillStyle = ACCENT
            ctx.fillRect(ROAD_X, -10, 5, H + 20)
            ctx.fillRect(ROAD_X + ROAD_W - 5, -10, 5, H + 20)
            /* lane dashes */
            ctx.fillStyle = 'rgba(246,241,231,0.85)'
            const dashOff = g.dist % 64
            for (const laneX of [ROAD_X + ROAD_W / 3, ROAD_X + (2 * ROAD_W) / 3]) {
                for (let y = -dashOff; y < H; y += 64) {
                    ctx.fillRect(laneX - 3, y, 6, 34)
                }
            }
            /* pickups + traffic */
            for (const p of g.pickups) drawPagePickup(ctx, p.x, p.y, g.t, p.phase)
            for (const c of g.traffic) drawCar(ctx, c.x, c.y, 54, 88, c.color, false, 0)
            /* player */
            drawCar(ctx, g.x, CAR_Y, 56, 90, INK, true, g.tilt)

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
                ctx.fillStyle = `rgba(228,87,46,${g.flash * 0.3})`
                ctx.fillRect(-20, -20, W + 40, H + 40)
            }

            rafRef.current = requestAnimationFrame(loop)
        }
        rafRef.current = requestAnimationFrame(loop)
        return () => cancelAnimationFrame(rafRef.current)
    }, [burst, sfxCollect, sfxNear, finish])

    useEffect(() => {
        const onKey = (e) => {
            const code = e.code
            const inFrame = frameRef.current?.contains(document.activeElement)
            if (code === 'ArrowLeft' || code === 'KeyA') keysRef.current.left = true
            if (code === 'ArrowRight' || code === 'KeyD') keysRef.current.right = true
            if (phaseRef.current === 'playing') {
                if (code === 'ArrowLeft' || code === 'ArrowRight') e.preventDefault()
                else if (code === 'KeyP' || code === 'Escape') togglePause()
            } else if (inFrame) {
                if (code === 'Space' || code === 'Enter') {
                    e.preventDefault()
                    if (phaseRef.current === 'idle' || phaseRef.current === 'over') startGame()
                    else if (phaseRef.current === 'paused') togglePause()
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
    }, [startGame, togglePause, setPhaseBoth])

    const toLogicalX = (clientX) => {
        const rect = canvasRef.current.getBoundingClientRect()
        return (clientX - rect.left) * (W / rect.width)
    }
    const onFramePointerDown = (e) => {
        if (e.target.closest('button')) return
        if (phaseRef.current === 'idle') { startGame(); return }
        if (phaseRef.current !== 'playing') return
        dragRef.current = toLogicalX(e.clientX)
        frameRef.current?.setPointerCapture?.(e.pointerId)
    }
    const onFramePointerMove = (e) => {
        if (phaseRef.current !== 'playing') return
        if (e.pointerType === 'mouse' && e.buttons === 0) return
        dragRef.current = toLogicalX(e.clientX)
    }
    const onEndDrag = () => { dragRef.current = null }

    const toggleSound = () => {
        const next = !soundOn
        setSoundOn(next)
        soundRef.current = next
    }

    const mainLabel = phase === 'idle' ? 'Start driving' : phase === 'playing' ? 'Pause' : phase === 'paused' ? 'Resume' : 'Play again'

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
                aria-label="Hope Racer game. Left and right arrows or A and D steer. Drag to steer on touch."
                onPointerDown={onFramePointerDown}
                onPointerMove={onFramePointerMove}
                onPointerUp={onEndDrag}
                onPointerCancel={onEndDrag}
            >
                <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />
                {phase === 'idle' && (
                    <div className="game-overlay">
                        <p className="game-overlay-eyebrow">Steer with ← → or drag · pages +25</p>
                        <h3 className="game-overlay-title">Keys, please</h3>
                        <p className="game-overlay-text">Hope’s driving. Dodge the traffic, grab the pages, and shave past cars for close-call bonuses.</p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                            Start driving →
                        </button>
                    </div>
                )}
                {phase === 'paused' && (
                    <div className="game-overlay">
                        <h3 className="game-overlay-title">Paused</h3>
                        <p className="game-overlay-text">Pit stop. Hope is adjusting the mirror.</p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={togglePause}>
                            Resume →
                        </button>
                    </div>
                )}
                {phase === 'over' && (
                    <div className="game-overlay">
                        <p className="game-overlay-eyebrow">{isNewBest ? '★ New best score!' : 'Hope met a crate with wheels'}</p>
                        <h3 className="game-overlay-title">Crashed</h3>
                        <p className="game-overlay-text">Score <strong>{score}</strong> · Best <strong>{best}</strong> · Pages <strong>{pages}</strong></p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                            Drive again →
                        </button>
                    </div>
                )}
            </div>

            <p className="game-hint">
                <span><kbd>←</kbd><kbd>→</kbd> / <kbd>A</kbd><kbd>D</kbd> or drag — steer</span>
                <span><kbd>P</kbd> — pause</span>
                <span>Pages +25 · Near miss +5 · Traffic = ouch</span>
            </p>
        </div>
    )
}
