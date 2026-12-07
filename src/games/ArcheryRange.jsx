import { useEffect, useRef, useState, useCallback } from 'react'
import { makeTone, rand, clamp, readBest, writeBest } from './sound'
import FullscreenButton from './FullscreenButton'
import { drawHopeFigure, INK, PAPER, PAPER_2, ACCENT, ACCENT_DARK } from './hopeDraw'

/* Bullseye Hope (archery) — drag to aim and draw, release to loose. Wind applies. */

const W = 960
const H = 480
const GY = 430
const BOW_X = 168
const BOW_Y = 332
const ROUND_MS = 60000
const BEST_KEY = 'archery-best'

function freshWorld() {
    return {
        arrows: [],
        targets: [],
        particles: [],
        popups: [],
        score: 0,
        elapsed: 0,
        spawnIn: 500,
        lastShotAt: -9999,
        wind: 0,
        aimAngle: -0.08,
        power: 0,
        aiming: false,
        charging: false,
        t: 0,
    }
}

function spawnTarget(g) {
    g.targets.push({
        x: rand(560, 940),
        y: rand(84, 320),
        r: rand(24, 36),
        vx: -rand(0.35, 1.05),
        bobAmp: rand(10, 34),
        bobSpeed: rand(0.02, 0.045),
        phase: rand(0, Math.PI * 2),
        baseY: 0,
        bornAt: g.elapsed,
    })
    const t = g.targets[g.targets.length - 1]
    t.baseY = t.y
}

function drawTarget(ctx, t, time) {
    const y = t.y + Math.sin(time * t.bobSpeed + t.phase) * t.bobAmp
    /* rings */
    ctx.beginPath(); ctx.arc(t.x, y, t.r, 0, Math.PI * 2); ctx.fillStyle = '#fffdf7'; ctx.fill()
    ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke()
    ctx.beginPath(); ctx.arc(t.x, y, t.r * 0.68, 0, Math.PI * 2); ctx.fillStyle = ACCENT; ctx.fill()
    ctx.lineWidth = 1.6; ctx.strokeStyle = INK; ctx.stroke()
    ctx.beginPath(); ctx.arc(t.x, y, t.r * 0.38, 0, Math.PI * 2); ctx.fillStyle = '#fffdf7'; ctx.fill()
    ctx.beginPath(); ctx.arc(t.x, y, t.r * 0.16, 0, Math.PI * 2); ctx.fillStyle = ACCENT_DARK; ctx.fill()
    /* string hanging to ground shadow */
    ctx.fillStyle = 'rgba(23,21,15,0.18)'
    ctx.beginPath()
    ctx.ellipse(t.x, GY + 6, t.r * 0.7, 4, 0, 0, Math.PI * 2)
    ctx.fill()
    return y
}

export default function ArcheryRange() {
    const canvasRef = useRef(null)
    const frameRef = useRef(null)
    const worldRef = useRef(freshWorld())
    const rafRef = useRef(null)
    const audioRef = useRef(null)
    const phaseRef = useRef('idle')
    const soundRef = useRef(true)
    const keysRef = useRef({ up: false, down: false, charge: false })

    const [phase, setPhase] = useState('idle')
    const [score, setScore] = useState(0)
    const [timeLeft, setTimeLeft] = useState(60)
    const [soundOn, setSoundOn] = useState(true)
    const [isNewBest, setIsNewBest] = useState(false)
    const [best, setBest] = useState(() => readBest(BEST_KEY))

    const tone = useCallback(makeTone(audioRef, soundRef), [])
    const sfxRelease = useCallback(() => { tone(240, 90, 0.09, 'triangle', 0.06); tone(700, 1100, 0.07, 'sine', 0.02) }, [tone])
    const sfxHit = useCallback((bull) => {
        if (bull) { tone(880, 880, 0.08, 'sine', 0.05); tone(1174, 1174, 0.08, 'sine', 0.045, 0.07); tone(1568, 1568, 0.14, 'sine', 0.045, 0.14) }
        else tone(660, 990, 0.09, 'sine', 0.05)
    }, [tone])
    const sfxEnd = useCallback(() => { tone(659, 659, 0.12, 'square', 0.03); tone(988, 988, 0.18, 'square', 0.03, 0.12) }, [tone])

    const setPhaseBoth = useCallback((p) => { phaseRef.current = p; setPhase(p) }, [])

    const burst = useCallback((x, y, n, color, speed = 3) => {
        const g = worldRef.current
        for (let i = 0; i < n; i++) {
            g.particles.push({ x, y, vx: rand(-speed, speed), vy: rand(-speed, speed * 0.6), r: rand(1.8, 3.8), life: rand(22, 44), maxLife: 44, color })
        }
    }, [])

    const startGame = useCallback(() => {
        worldRef.current = freshWorld()
        setScore(0)
        setTimeLeft(60)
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
        setBest((prev) => {
            if (g.score > prev) {
                setIsNewBest(true)
                writeBest(BEST_KEY, g.score)
                return g.score
            }
            return prev
        })
        setPhaseBoth('over')
    }, [sfxEnd, setPhaseBoth])

    const fire = useCallback(() => {
        const g = worldRef.current
        if (phaseRef.current !== 'playing') return
        if (g.elapsed - g.lastShotAt < 380) return
        if (g.power < 14) return
        const speed = 7 + (g.power / 240) * 11
        g.arrows.push({
            x: BOW_X + Math.cos(g.aimAngle) * 40,
            y: BOW_Y + Math.sin(g.aimAngle) * 40,
            vx: Math.cos(g.aimAngle) * speed,
            vy: Math.sin(g.aimAngle) * speed,
            ang: g.aimAngle,
        })
        g.lastShotAt = g.elapsed
        g.wind = Math.round(rand(-3, 3))
        g.aiming = false
        g.charging = false
        g.power = 0
        sfxRelease()
    }, [sfxRelease])

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        canvas.width = W * dpr
        canvas.height = H * dpr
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
                hudTick += dtMs
                if (hudTick > 150) {
                    hudTick = 0
                    setTimeLeft(Math.max(0, Math.ceil((ROUND_MS - g.elapsed) / 1000)))
                }
                if (g.elapsed >= ROUND_MS) { finish() }

                /* keyboard aim + charge */
                if (keysRef.current.up) g.aimAngle = clamp(g.aimAngle - 0.022 * dtF, -0.95, 0.95)
                if (keysRef.current.down) g.aimAngle = clamp(g.aimAngle + 0.022 * dtF, -0.95, 0.95)
                if (keysRef.current.charge) {
                    g.charging = true
                    g.power = clamp(g.power + 3.2 * dtF, 0, 240)
                }

                /* spawns */
                g.spawnIn -= dtMs
                if (g.spawnIn <= 0 && g.targets.length < 5) {
                    spawnTarget(g)
                    g.spawnIn = rand(1200, 2000)
                }
                for (const t of g.targets) t.x += t.vx * dtF
                g.targets = g.targets.filter((t) => t.x > -50)

                /* arrows */
                for (const a of g.arrows) {
                    a.vy += 0.16 * dtF
                    a.vx += g.wind * 0.012 * dtF
                    a.x += a.vx * dtF
                    a.y += a.vy * dtF
                    a.ang = Math.atan2(a.vy, a.vx)
                }
                /* hits */
                for (let ai = g.arrows.length - 1; ai >= 0; ai--) {
                    const a = g.arrows[ai]
                    let consumed = false
                    for (let ti = g.targets.length - 1; ti >= 0; ti--) {
                        const t = g.targets[ti]
                        const ty = t.y + Math.sin(g.t * t.bobSpeed * 20 + t.phase) * 0 + Math.sin((g.elapsed / 1000) * t.bobSpeed + t.phase) * t.bobAmp
                        const d = Math.hypot(a.x - t.x, a.y - ty)
                        if (d <= t.r) {
                            const ratio = d / t.r
                            const pts = ratio < 0.25 ? 50 : ratio < 0.55 ? 25 : 10
                            const bull = pts === 50
                            g.score += pts
                            setScore(g.score)
                            g.popups.push({ x: t.x, y: ty - t.r - 8, text: bull ? `BULLSEYE +50` : `+${pts}`, life: 55 })
                            burst(t.x, ty, bull ? 22 : 12, bull ? ACCENT : INK, 3.2)
                            if (bull) burst(t.x, ty, 10, '#e9a13b', 2.2)
                            sfxHit(bull)
                            g.targets.splice(ti, 1)
                            consumed = true
                            break
                        }
                    }
                    if (consumed || a.x > W + 30 || a.y > GY + 10 || a.y < -30) g.arrows.splice(ai, 1)
                }
            } else if (ph === 'idle') {
                g.aimAngle = -0.08 + Math.sin(g.t * 1.4) * 0.06
                if (g.targets.length === 0) {
                    spawnTarget(g)
                    spawnTarget(g)
                    g.targets[0].x = 640; g.targets[0].baseY = g.targets[0].y
                    g.targets[1].x = 830
                }
                for (const t of g.targets) {
                    t.x += t.vx * 0.4 * dtF
                    if (t.x < 520) t.x = rand(700, 920)
                }
            }

            if (ph !== 'paused') {
                for (const pt of g.particles) { pt.x += pt.vx * dtF; pt.y += pt.vy * dtF; pt.vy += 0.1 * dtF; pt.life -= dtF }
                g.particles = g.particles.filter((p) => p.life > 0)
                for (const p of g.popups) { p.y -= 0.8 * dtF; p.life -= dtF }
                g.popups = g.popups.filter((p) => p.life > 0)
            }

            /* ------- draw ------- */
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            const grad = ctx.createLinearGradient(0, 0, 0, GY)
            grad.addColorStop(0, '#fdfaf2')
            grad.addColorStop(1, PAPER_2)
            ctx.fillStyle = grad
            ctx.fillRect(0, 0, W, H)
            ctx.fillStyle = ACCENT
            ctx.beginPath(); ctx.arc(886, 60, 25, 0, Math.PI * 2); ctx.fill()
            ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke()
            ctx.fillStyle = 'rgba(255,253,247,0.85)'
            for (const cx of [300, 560, 760]) {
                ctx.beginPath()
                ctx.ellipse(cx + Math.sin(g.t * 0.5 + cx) * 8, 54, 32, 10, 0, 0, Math.PI * 2)
                ctx.fill()
            }
            /* distant skyline */
            ctx.fillStyle = '#e7dcc0'
            const off = (g.t * 4) % 90
            for (let x = -off; x < W; x += 90) ctx.fillRect(x, GY - 34 - ((x * 37) % 26), 52, 60)
            /* ground */
            ctx.fillStyle = PAPER_2
            ctx.fillRect(0, GY, W, H - GY)
            ctx.fillStyle = INK
            ctx.fillRect(0, GY, W, 3)
            ctx.strokeStyle = 'rgba(23,21,15,0.5)'
            ctx.lineWidth = 1.6
            for (let x = 14; x < W; x += 34) {
                ctx.beginPath()
                ctx.moveTo(x, GY + 3)
                ctx.lineTo(x - 3, GY + 12)
                ctx.stroke()
            }

            /* wind indicator */
            if (ph === 'playing' || ph === 'paused') {
                ctx.font = '700 14px "JetBrains Mono", monospace'
                ctx.textAlign = 'center'
                ctx.fillStyle = INK
                const arrow = g.wind > 0 ? '→'.repeat(g.wind) : g.wind < 0 ? '←'.repeat(-g.wind) : '·'
                ctx.fillText(`WIND ${arrow} ${g.wind > 0 ? '+' : ''}${g.wind}`, W / 2, 34)
            }

            /* targets */
            for (const t of g.targets) {
                const ty = t.y + Math.sin((g.elapsed / 1000) * t.bobSpeed + t.phase) * t.bobAmp
                drawTarget(ctx, { ...t, y: ty }, g.t)
                t._drawY = ty
            }

            /* archer Hope */
            drawHopeFigure(ctx, 122, GY + 2, { scale: 1.18, legPhase: 0 })

            /* bow + string + arrow */
            ctx.save()
            ctx.translate(BOW_X, BOW_Y)
            ctx.rotate(g.aimAngle)
            const pull = (g.aiming || g.charging) ? g.power * 0.32 : 0
            const topTip = { x: Math.cos(-1.15) * 38, y: Math.sin(-1.15) * 38 }
            const botTip = { x: Math.cos(1.15) * 38, y: Math.sin(1.15) * 38 }
            ctx.strokeStyle = INK
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.moveTo(topTip.x, topTip.y)
            ctx.lineTo(-pull, 0)
            ctx.lineTo(botTip.x, botTip.y)
            ctx.stroke()
            ctx.strokeStyle = '#8a6a3b'
            ctx.lineWidth = 5
            ctx.lineCap = 'round'
            ctx.beginPath()
            ctx.arc(0, 0, 38, -1.15, 1.15)
            ctx.stroke()
            /* held arrow */
            if ((g.aiming || g.charging) && g.power > 6) {
                ctx.strokeStyle = INK
                ctx.lineWidth = 3
                ctx.beginPath()
                ctx.moveTo(-pull, 0)
                ctx.lineTo(52, 0)
                ctx.stroke()
                ctx.fillStyle = ACCENT
                ctx.beginPath()
                ctx.moveTo(52, -4)
                ctx.lineTo(62, 0)
                ctx.lineTo(52, 4)
                ctx.closePath()
                ctx.fill()
                ctx.strokeStyle = ACCENT_DARK
                ctx.lineWidth = 2.4
                ctx.beginPath()
                ctx.moveTo(-pull, 0)
                ctx.lineTo(-pull - 8, -5)
                ctx.moveTo(-pull, 0)
                ctx.lineTo(-pull - 8, 5)
                ctx.stroke()
            }
            ctx.restore()

            /* flying arrows */
            for (const a of g.arrows) {
                ctx.save()
                ctx.translate(a.x, a.y)
                ctx.rotate(a.ang)
                ctx.strokeStyle = INK
                ctx.lineWidth = 3
                ctx.lineCap = 'round'
                ctx.beginPath()
                ctx.moveTo(-16, 0)
                ctx.lineTo(10, 0)
                ctx.stroke()
                ctx.fillStyle = ACCENT
                ctx.beginPath()
                ctx.moveTo(10, -4)
                ctx.lineTo(20, 0)
                ctx.lineTo(10, 4)
                ctx.closePath()
                ctx.fill()
                ctx.strokeStyle = ACCENT_DARK
                ctx.lineWidth = 2.2
                ctx.beginPath()
                ctx.moveTo(-16, 0)
                ctx.lineTo(-22, -5)
                ctx.moveTo(-16, 0)
                ctx.lineTo(-22, 5)
                ctx.stroke()
                ctx.restore()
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

            rafRef.current = requestAnimationFrame(loop)
        }
        rafRef.current = requestAnimationFrame(loop)
        return () => cancelAnimationFrame(rafRef.current)
    }, [burst, sfxHit])

    useEffect(() => {
        const onKey = (e) => {
            const code = e.code
            const inFrame = frameRef.current?.contains(document.activeElement)
            if (code === 'ArrowUp' || code === 'KeyW') keysRef.current.up = true
            if (code === 'ArrowDown' || code === 'KeyS') keysRef.current.down = true
            if (phaseRef.current === 'playing') {
                if (code === 'ArrowUp' || code === 'ArrowDown') e.preventDefault()
                if (code === 'Space') { e.preventDefault(); keysRef.current.charge = true }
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
            if (e.code === 'ArrowUp' || e.code === 'KeyW') keysRef.current.up = false
            if (e.code === 'ArrowDown' || e.code === 'KeyS') keysRef.current.down = false
            if (e.code === 'Space') {
                keysRef.current.charge = false
                if (phaseRef.current === 'playing' && worldRef.current.charging) fire()
            }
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
    }, [fire, startGame, togglePause, setPhaseBoth])

    const toLogical = (e) => {
        const rect = canvasRef.current.getBoundingClientRect()
        return {
            x: (e.clientX - rect.left) * (W / rect.width),
            y: (e.clientY - rect.top) * (H / rect.height),
        }
    }

    const onFramePointerDown = (e) => {
        if (e.target.closest('button')) return
        if (phaseRef.current === 'idle') { startGame(); return }
        if (phaseRef.current !== 'playing') return
        const p = toLogical(e)
        const g = worldRef.current
        g.aimAngle = clamp(Math.atan2(p.y - BOW_Y, p.x - BOW_X), -0.95, 0.95)
        g.power = clamp(Math.hypot(p.x - BOW_X, p.y - BOW_Y) - 40, 0, 240)
        g.aiming = true
        frameRef.current?.setPointerCapture?.(e.pointerId)
    }
    const onFramePointerMove = (e) => {
        const g = worldRef.current
        if (phaseRef.current !== 'playing' || !g.aiming) return
        const p = toLogical(e)
        g.aimAngle = clamp(Math.atan2(p.y - BOW_Y, p.x - BOW_X), -0.95, 0.95)
        g.power = clamp(Math.hypot(p.x - BOW_X, p.y - BOW_Y) - 40, 0, 240)
    }
    const onFramePointerUp = () => {
        if (phaseRef.current === 'playing' && worldRef.current.aiming) fire()
    }

    const toggleSound = () => {
        const next = !soundOn
        setSoundOn(next)
        soundRef.current = next
    }

    const mainLabel = phase === 'idle' ? 'Start shooting' : phase === 'playing' ? 'Pause' : phase === 'paused' ? 'Resume' : 'Play again'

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
                aria-label="Bullseye Hope archery game. Drag to aim and pull, release to shoot. Arrow keys aim, hold Space to charge."
                onPointerDown={onFramePointerDown}
                onPointerMove={onFramePointerMove}
                onPointerUp={onFramePointerUp}
                onPointerCancel={onFramePointerUp}
            >
                <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />
                {phase === 'idle' && (
                    <div className="game-overlay">
                        <p className="game-overlay-eyebrow">Drag to aim &amp; pull · release to loose · mind the wind</p>
                        <h3 className="game-overlay-title">Bullseye?</h3>
                        <p className="game-overlay-text">Sixty seconds of targets. Bullseyes pay 50, outer rings pay 10. Hope has been practicing.</p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                            Start shooting →
                        </button>
                    </div>
                )}
                {phase === 'paused' && (
                    <div className="game-overlay">
                        <h3 className="game-overlay-title">Paused</h3>
                        <p className="game-overlay-text">Bow arm resting. Targets judging silently.</p>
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
                            Shoot again →
                        </button>
                    </div>
                )}
            </div>

            <p className="game-hint">
                <span>Drag — aim &amp; pull · Release — loose</span>
                <span><kbd>↑</kbd><kbd>↓</kbd> aim · hold <kbd>Space</kbd> charge</span>
                <span><kbd>P</kbd> — pause</span>
                <span>Bullseye +50 · Wind lies</span>
            </p>
        </div>
    )
}
