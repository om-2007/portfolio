import { useEffect, useRef, useState, useCallback } from 'react'
import { makeTone, rand, clamp, readBest, writeBest } from './sound'
import FullscreenButton from './FullscreenButton'
import { drawHopeFigure, INK, PAPER, PAPER_2, ACCENT, ACCENT_DARK } from './hopeDraw'

/* Hope Blaster — twin-stick arena shooter.
   WASD/arrows move, mouse aims, hold to fire. Touch: dual virtual sticks. */

const W = 960
const H = 480
const BEST_KEY = 'hope-blaster-best'
const ARENA = { x: 18, y: 18, w: W - 36, h: H - 36 }

function freshWorld() {
    return {
        player: { x: W / 2, y: H / 2, vx: 0, vy: 0, hp: 3, iframes: 0, flashAt: -9999 },
        aim: 0,
        firing: false,
        lastShot: 0,
        bullets: [],
        enemies: [],
        particles: [],
        popups: [],
        spawnIn: 700,
        elapsed: 0,
        score: 0,
        shake: 0,
        flash: 0,
        t: 0,
    }
}

function spawnEnemy(g) {
    const roll = Math.random()
    const progress = clamp(g.elapsed / 90000, 0, 1)
    let type = 'grunt'
    if (roll < 0.14 + progress * 0.12) type = 'tank'
    else if (roll < 0.38 + progress * 0.2) type = 'dart'
    const side = Math.floor(rand(0, 4))
    let x = rand(ARENA.x + 30, ARENA.x + ARENA.w - 30)
    let y = ARENA.y + 30
    if (side === 0) { y = ARENA.y + 26 }
    else if (side === 1) { y = ARENA.y + ARENA.h - 26 }
    else if (side === 2) { x = ARENA.x + 26; y = rand(ARENA.y + 30, ARENA.y + ARENA.h - 30) }
    else { x = ARENA.x + ARENA.w - 26; y = rand(ARENA.y + 30, ARENA.y + ARENA.h - 30) }
    const conf = {
        grunt: { r: 17, hp: 1, speed: rand(1.05, 1.55), pts: 10, color: '#221f19' },
        dart: { r: 12, hp: 1, speed: rand(2.2, 3), pts: 15, color: ACCENT_DARK },
        tank: { r: 26, hp: 4, speed: rand(0.65, 0.9), pts: 40, color: '#17150f' },
    }[type]
    g.enemies.push({ x, y, vx: 0, vy: 0, type, ...conf, maxHp: conf.hp, phase: rand(0, Math.PI * 2) })
}

function drawBlob(ctx, e, t) {
    ctx.save()
    ctx.translate(e.x, e.y)
    const wob = 1 + Math.sin(t * 4 + e.phase) * 0.07
    ctx.scale(wob, 2 - wob > 0 ? 1 / wob : 1)
    ctx.beginPath()
    ctx.arc(0, 0, e.r, 0, Math.PI * 2)
    ctx.fillStyle = e.color
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = INK
    ctx.stroke()
    /* angry eyes */
    ctx.fillStyle = PAPER
    ctx.beginPath()
    ctx.arc(-e.r * 0.34, -e.r * 0.12, e.r * 0.2, 0, Math.PI * 2)
    ctx.arc(e.r * 0.34, -e.r * 0.12, e.r * 0.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = PAPER
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-e.r * 0.52, -e.r * 0.42)
    ctx.lineTo(-e.r * 0.16, -e.r * 0.24)
    ctx.moveTo(e.r * 0.52, -e.r * 0.42)
    ctx.lineTo(e.r * 0.16, -e.r * 0.24)
    ctx.stroke()
    /* zigzag mouth */
    ctx.lineWidth = 2
    ctx.beginPath()
    const my = e.r * 0.38
    ctx.moveTo(-e.r * 0.4, my)
    for (let i = 1; i <= 4; i++) {
        ctx.lineTo(-e.r * 0.4 + (e.r * 0.8 * i) / 4, my + (i % 2 === 0 ? 0 : e.r * 0.12))
    }
    ctx.stroke()
    ctx.restore()
    /* hp pips for tanks */
    if (e.maxHp > 1 && e.hp < e.maxHp) {
        ctx.fillStyle = INK
        for (let i = 0; i < e.maxHp; i++) {
            ctx.beginPath()
            ctx.arc(e.x - 12 + i * 8, e.y - e.r - 10, 2.6, 0, Math.PI * 2)
            ctx.fillStyle = i < e.hp ? ACCENT : 'rgba(23,21,15,0.25)'
            ctx.fill()
        }
    }
}

export default function HopeBlaster() {
    const canvasRef = useRef(null)
    const frameRef = useRef(null)
    const worldRef = useRef(freshWorld())
    const rafRef = useRef(null)
    const audioRef = useRef(null)
    const phaseRef = useRef('idle')
    const soundRef = useRef(true)
    const keysRef = useRef({})
    const mouseRef = useRef({ x: W / 2 + 100, y: H / 2, down: false, active: false })
    const sticksRef = useRef({ move: null, aim: null })

    const [phase, setPhase] = useState('idle')
    const [score, setScore] = useState(0)
    const [hearts, setHearts] = useState(3)
    const [seconds, setSeconds] = useState(0)
    const [soundOn, setSoundOn] = useState(true)
    const [isNewBest, setIsNewBest] = useState(false)
    const [best, setBest] = useState(() => readBest(BEST_KEY))

    const tone = useCallback(makeTone(audioRef, soundRef), [])
    const sfxShoot = useCallback(() => tone(920, 320, 0.05, 'square', 0.018), [tone])
    const sfxHit = useCallback(() => tone(660, 990, 0.07, 'sine', 0.04), [tone])
    const sfxDie = useCallback(() => { tone(500, 200, 0.12, 'triangle', 0.05); tone(880, 1320, 0.09, 'sine', 0.035, 0.05) }, [tone])
    const sfxHurt = useCallback(() => tone(220, 60, 0.22, 'sawtooth', 0.06), [tone])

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
        setHearts(3)
        setSeconds(0)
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
            const p = g.player
            g.t += dtF * 0.05

            if (ph === 'playing') {
                g.elapsed += dtMs
                hudTick += dtMs
                if (hudTick > 200) { hudTick = 0; setSeconds(Math.floor(g.elapsed / 1000)) }

                /* movement: keys + move stick */
                let mx = 0
                let my = 0
                if (keysRef.current.left) mx -= 1
                if (keysRef.current.right) mx += 1
                if (keysRef.current.up) my -= 1
                if (keysRef.current.down) my += 1
                const st = sticksRef.current
                if (st.move) {
                    const dx = st.move.x - st.move.ox
                    const dy = st.move.y - st.move.oy
                    const len = Math.hypot(dx, dy)
                    if (len > 8) { mx = dx / Math.max(len, 40); my = dy / Math.max(len, 40) }
                }
                const mlen = Math.hypot(mx, my)
                if (mlen > 0.01) {
                    const sp = 3.4 * Math.min(1, mlen)
                    p.vx += (mx / (mlen || 1)) * sp * 0.35 * dtF
                    p.vy += (my / (mlen || 1)) * sp * 0.35 * dtF
                }
                p.vx *= Math.pow(0.82, dtF)
                p.vy *= Math.pow(0.82, dtF)
                p.x = clamp(p.x + p.vx * dtF, ARENA.x + 24, ARENA.x + ARENA.w - 24)
                p.y = clamp(p.y + p.vy * dtF, ARENA.y + 24, ARENA.y + ARENA.h - 24)

                /* aim */
                let firing = false
                if (st.aim) {
                    const dx = st.aim.x - st.aim.ox
                    const dy = st.aim.y - st.aim.oy
                    if (Math.hypot(dx, dy) > 14) {
                        g.aim = Math.atan2(dy, dx)
                        firing = true
                    }
                } else if (mouseRef.current.active) {
                    g.aim = Math.atan2(mouseRef.current.y - p.y, mouseRef.current.x - p.x)
                    firing = mouseRef.current.down
                }

                /* shoot */
                if (firing && g.elapsed - g.lastShot >= 135) {
                    g.lastShot = g.elapsed
                    const mxp = p.x + Math.cos(g.aim) * 34
                    const myp = p.y + Math.sin(g.aim) * 34
                    g.bullets.push({ x: mxp, y: myp, vx: Math.cos(g.aim) * 12, vy: Math.sin(g.aim) * 12, life: 55 })
                    p.vx -= Math.cos(g.aim) * 0.5
                    p.vy -= Math.sin(g.aim) * 0.5
                    p.flashAt = g.elapsed
                    sfxShoot()
                }

                /* bullets */
                for (const b of g.bullets) {
                    b.x += b.vx * dtF
                    b.y += b.vy * dtF
                    b.life -= dtF
                }
                g.bullets = g.bullets.filter((b) => b.life > 0 && b.x > 0 && b.x < W && b.y > 0 && b.y < H)

                /* spawn */
                g.spawnIn -= dtMs
                if (g.spawnIn <= 0 && g.enemies.length < 14) {
                    spawnEnemy(g)
                    const progress = clamp(g.elapsed / 90000, 0, 1)
                    g.spawnIn = (1150 - progress * 600) * rand(0.75, 1.2)
                }

                /* enemies move + bullet hits */
                for (const e of g.enemies) {
                    const dx = p.x - e.x
                    const dy = p.y - e.y
                    const d = Math.hypot(dx, dy) || 1
                    const wob = Math.sin(g.t * 3 + e.phase) * 0.3
                    e.vx = (dx / d) * e.speed + (-dy / d) * wob * 0.4
                    e.vy = (dy / d) * e.speed + (dx / d) * wob * 0.4
                    e.x += e.vx * dtF
                    e.y += e.vy * dtF
                }
                for (let bi = g.bullets.length - 1; bi >= 0; bi--) {
                    const b = g.bullets[bi]
                    let used = false
                    for (let ei = g.enemies.length - 1; ei >= 0; ei--) {
                        const e = g.enemies[ei]
                        if (Math.hypot(b.x - e.x, b.y - e.y) <= e.r + 5) {
                            used = true
                            e.hp -= 1
                            e.x += b.vx * 0.35
                            e.y += b.vy * 0.35
                            if (e.hp <= 0) {
                                g.score += e.pts
                                setScore(g.score)
                                g.popups.push({ x: e.x, y: e.y - e.r - 8, text: `+${e.pts}`, life: 45 })
                                burst(e.x, e.y, e.type === 'tank' ? 20 : 11, e.type === 'dart' ? ACCENT_DARK : INK, 3.2)
                                sfxDie()
                                g.enemies.splice(ei, 1)
                            } else {
                                burst(b.x, b.y, 5, INK, 2)
                                sfxHit()
                            }
                            break
                        }
                    }
                    if (used) g.bullets.splice(bi, 1)
                }

                /* player damage */
                if (p.iframes > 0) p.iframes -= dtMs
                if (p.iframes <= 0) {
                    for (let ei = g.enemies.length - 1; ei >= 0; ei--) {
                        const e = g.enemies[ei]
                        if (Math.hypot(p.x - e.x, p.y - e.y) < e.r + 20) {
                            p.hp -= 1
                            setHearts(Math.max(p.hp, 0))
                            p.iframes = 1100
                            g.shake = 9
                            g.flash = 0.5
                            const ang = Math.atan2(p.y - e.y, p.x - e.x)
                            p.vx += Math.cos(ang) * 7
                            p.vy += Math.sin(ang) * 7
                            burst(p.x, p.y, 16, ACCENT, 3.4)
                            sfxHurt()
                            g.enemies.splice(ei, 1)
                            if (p.hp <= 0) finish()
                            break
                        }
                    }
                }
            }

            if (ph !== 'paused') {
                for (const pt of g.particles) { pt.x += pt.vx * dtF; pt.y += pt.vy * dtF; pt.vy += 0.1 * dtF; pt.life -= dtF }
                g.particles = g.particles.filter((pt) => pt.life > 0)
                for (const pp of g.popups) { pp.y -= 0.8 * dtF; pp.life -= dtF }
                g.popups = g.popups.filter((pp) => pp.life > 0)
            }
            if (g.shake > 0.2) g.shake *= Math.pow(0.88, dtF); else g.shake = 0
            if (g.flash > 0) g.flash = Math.max(0, g.flash - dtF * 0.03)

            /* ------- draw ------- */
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            if (g.shake > 0 && !reduced) ctx.translate(rand(-g.shake, g.shake) * 0.5, rand(-g.shake, g.shake) * 0.5)
            const grad = ctx.createLinearGradient(0, 0, W, H)
            grad.addColorStop(0, '#fdfaf2')
            grad.addColorStop(1, '#f3ead3')
            ctx.fillStyle = grad
            ctx.fillRect(-20, -20, W + 40, H + 40)
            /* arena */
            ctx.beginPath()
            ctx.roundRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h, 16)
            ctx.fillStyle = '#fbf6e9'
            ctx.fill()
            ctx.lineWidth = 3
            ctx.strokeStyle = INK
            ctx.stroke()
            ctx.fillStyle = 'rgba(23,21,15,0.5)'
            for (const [cx, cy] of [[ARENA.x + 16, ARENA.y + 16], [ARENA.x + ARENA.w - 16, ARENA.y + 16], [ARENA.x + 16, ARENA.y + ARENA.h - 16], [ARENA.x + ARENA.w - 16, ARENA.y + ARENA.h - 16]]) {
                ctx.beginPath(); ctx.arc(cx, cy, 3.4, 0, Math.PI * 2); ctx.fill()
            }
            /* floor grid dots */
            ctx.fillStyle = 'rgba(23,21,15,0.1)'
            for (let gx = ARENA.x + 60; gx < ARENA.x + ARENA.w - 30; gx += 60) {
                for (let gy = ARENA.y + 60; gy < ARENA.y + ARENA.h - 30; gy += 60) {
                    ctx.beginPath(); ctx.arc(gx, gy, 1.8, 0, Math.PI * 2); ctx.fill()
                }
            }

            for (const e of g.enemies) drawBlob(ctx, e, g.t)

            /* bullets */
            for (const b of g.bullets) {
                ctx.beginPath()
                ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2)
                ctx.fillStyle = ACCENT
                ctx.fill()
                ctx.lineWidth = 1.4
                ctx.strokeStyle = INK
                ctx.stroke()
            }

            /* player (blink during iframes) */
            const blink = p.iframes > 0 && Math.floor(g.elapsed / 110) % 2 === 0
            if (!blink || ph !== 'playing') {
                ctx.save()
                ctx.globalAlpha = blink ? 0.35 : 1
                drawHopeFigure(ctx, p.x, p.y + 22, { scale: 0.58, tilt: clamp(p.vx * 0.012, -0.15, 0.15), legPhase: g.t * 6 })
                /* blaster */
                ctx.translate(p.x, p.y - 6)
                ctx.rotate(g.aim)
                ctx.beginPath()
                ctx.roundRect(10, -5, 30, 10, 4)
                ctx.fillStyle = INK
                ctx.fill()
                ctx.lineWidth = 1.6
                ctx.strokeStyle = INK
                ctx.stroke()
                ctx.fillStyle = ACCENT
                ctx.beginPath()
                ctx.arc(38, 0, 4, 0, Math.PI * 2)
                ctx.fill()
                if (g.elapsed - p.flashAt < 70 && ph === 'playing') {
                    ctx.fillStyle = '#e9a13b'
                    ctx.beginPath()
                    for (let i = 0; i < 6; i++) {
                        const a = (i / 6) * Math.PI * 2
                        const rr2 = i % 2 === 0 ? 11 : 5
                        const sx = 44 + Math.cos(a) * rr2
                        const sy2 = Math.sin(a) * rr2
                        if (i === 0) ctx.moveTo(sx, sy2); else ctx.lineTo(sx, sy2)
                    }
                    ctx.closePath()
                    ctx.fill()
                }
                ctx.restore()
            }

            /* touch sticks */
            const drawStick = (stick) => {
                if (!stick) return
                ctx.beginPath(); ctx.arc(stick.ox, stick.oy, 34, 0, Math.PI * 2)
                ctx.fillStyle = 'rgba(255,253,247,0.65)'; ctx.fill()
                ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke()
                const dx = clamp(stick.x - stick.ox, -26, 26)
                const dy = clamp(stick.y - stick.oy, -26, 26)
                ctx.beginPath(); ctx.arc(stick.ox + dx, stick.oy + dy, 15, 0, Math.PI * 2)
                ctx.fillStyle = ACCENT; ctx.fill()
                ctx.strokeStyle = INK; ctx.stroke()
            }
            drawStick(sticksRef.current.move)
            drawStick(sticksRef.current.aim)

            for (const pt of g.particles) {
                ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1)
                ctx.fillStyle = pt.color
                ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill()
            }
            ctx.globalAlpha = 1
            ctx.font = '700 17px "JetBrains Mono", monospace'
            ctx.textAlign = 'center'
            for (const pp of g.popups) {
                ctx.globalAlpha = clamp(pp.life / 45, 0, 1)
                ctx.fillStyle = ACCENT_DARK
                ctx.fillText(pp.text, pp.x, pp.y)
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
    }, [burst, sfxShoot, sfxHit, sfxDie, sfxHurt, finish])

    useEffect(() => {
        const dirs = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' }
        const onKey = (e) => {
            const code = e.code
            const inFrame = frameRef.current?.contains(document.activeElement)
            if (dirs[code]) {
                keysRef.current[dirs[code]] = true
                if (phaseRef.current === 'playing') e.preventDefault()
            }
            if (phaseRef.current === 'playing') {
                if (code === 'KeyP' || code === 'Escape') togglePause()
            } else if (inFrame) {
                if (code === 'Space' || code === 'Enter') {
                    e.preventDefault()
                    if (phaseRef.current === 'idle' || phaseRef.current === 'over') startGame()
                    else if (phaseRef.current === 'paused') togglePause()
                } else if (code === 'KeyP' && phaseRef.current === 'paused') togglePause()
            }
        }
        const onKeyUp = (e) => {
            if (dirs[e.code]) keysRef.current[dirs[e.code]] = false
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
        frameRef.current?.setPointerCapture?.(e.pointerId)
        if (e.pointerType === 'mouse') {
            mouseRef.current = { x: p.x, y: p.y, down: true, active: true }
        } else {
            const sticks = sticksRef.current
            if (p.x < W / 2 && !sticks.move) sticks.move = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y }
            else if (!sticks.aim) sticks.aim = { id: e.pointerId, ox: p.x, oy: p.y, x: p.x, y: p.y }
        }
    }
    const onFramePointerMove = (e) => {
        const p = toLogical(e)
        if (e.pointerType === 'mouse' && phaseRef.current === 'playing') {
            mouseRef.current.x = p.x
            mouseRef.current.y = p.y
            mouseRef.current.active = true
        }
        const sticks = sticksRef.current
        if (sticks.move?.id === e.pointerId) { sticks.move.x = p.x; sticks.move.y = p.y }
        if (sticks.aim?.id === e.pointerId) { sticks.aim.x = p.x; sticks.aim.y = p.y }
    }
    const onFramePointerUp = (e) => {
        if (e.pointerType === 'mouse') mouseRef.current.down = false
        const sticks = sticksRef.current
        if (sticks.move?.id === e.pointerId) sticks.move = null
        if (sticks.aim?.id === e.pointerId) sticks.aim = null
    }

    const toggleSound = () => {
        const next = !soundOn
        setSoundOn(next)
        soundRef.current = next
    }

    const timeText = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
    const mainLabel = phase === 'idle' ? 'Start blasting' : phase === 'playing' ? 'Pause' : phase === 'paused' ? 'Resume' : 'Play again'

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
                    <span className="game-hud-label">Hearts</span>
                    <span className="game-hud-value game-pages">{'♥'.repeat(Math.max(hearts, 0)) || '—'}</span>
                </div>
                <div className="game-hud-item">
                    <span className="game-hud-label">Time</span>
                    <span className="game-hud-value">{timeText}</span>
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
                aria-label="Hope Blaster arena shooter. WASD or arrow keys move, mouse aims, hold to fire. On touch, left thumb moves and right thumb aims and fires."
                onPointerDown={onFramePointerDown}
                onPointerMove={onFramePointerMove}
                onPointerUp={onFramePointerUp}
                onPointerCancel={onFramePointerUp}
            >
                <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />
                {phase === 'idle' && (
                    <div className="game-overlay">
                        <p className="game-overlay-eyebrow">WASD move · mouse aim · hold to fire</p>
                        <h3 className="game-overlay-title">Blast responsibly</h3>
                        <p className="game-overlay-text">Ink blobs are coming for Hope. Three hearts, endless waves — try not to get hugged.</p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                            Start blasting →
                        </button>
                    </div>
                )}
                {phase === 'paused' && (
                    <div className="game-overlay">
                        <h3 className="game-overlay-title">Paused</h3>
                        <p className="game-overlay-text">The blobs are politely waiting.</p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={togglePause}>
                            Resume →
                        </button>
                    </div>
                )}
                {phase === 'over' && (
                    <div className="game-overlay">
                        <p className="game-overlay-eyebrow">{isNewBest ? '★ New best score!' : 'Blobs win this round'}</p>
                        <h3 className="game-overlay-title">Game over</h3>
                        <p className="game-overlay-text">Score <strong>{score}</strong> · Best <strong>{best}</strong> · Survived <strong>{timeText}</strong></p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                            Blast again →
                        </button>
                    </div>
                )}
            </div>

            <p className="game-hint">
                <span><kbd>WASD</kbd> / <kbd>←↑↓→</kbd> — move</span>
                <span>Mouse — aim · hold — fire</span>
                <span>Touch — two thumbs, two sticks</span>
                <span><kbd>P</kbd> — pause</span>
            </p>
        </div>
    )
}
