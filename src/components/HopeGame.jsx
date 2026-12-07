import { useEffect, useRef, useState, useCallback } from 'react'
import useScrollReveal from '../hooks/useScrollReveal'
import FullscreenButton from '../games/FullscreenButton'

/* Hope Runner — a one-button endless runner starring Hope.
   Jump (twice for a double jump), collect orange pages, dodge ink crates. */

const W = 960
const H = 380
const GY = 318
const PLAYER_X = 132
const BEST_KEY = 'hope-runner-best'

const INK = '#17150f'
const INK_SOFT = '#221f19'
const PAPER = '#f6f1e7'
const PAPER_CARD = '#fffdf7'
const PAPER_2 = '#efe7d6'
const LINE = '#ddd3bf'
const ACCENT = '#e4572e'
const ACCENT_DARK = '#bc3f12'

const rand = (min, max) => min + Math.random() * (max - min)
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

function rr(ctx, x, y, w, h, r) {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.lineTo(x + w - r, y)
    ctx.arcTo(x + w, y, x + w, y + r, r)
    ctx.lineTo(x + w, y + h - r)
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r)
    ctx.lineTo(x + r, y + h)
    ctx.arcTo(x, y + h, x, y + h - r, r)
    ctx.lineTo(x, y + r)
    ctx.arcTo(x, y, x + r, y, r)
    ctx.closePath()
}

function makeBuildings() {
    const arr = []
    let x = -30
    while (x < W + 120) {
        const w = rand(46, 96)
        arr.push({ x, w, h: rand(70, 175), windows: Math.floor(rand(4, 12)) })
        x += w + rand(6, 26)
    }
    return arr
}

function makeClouds() {
    return Array.from({ length: 7 }, () => ({
        x: rand(-80, W),
        y: rand(18, 105),
        s: rand(0.7, 1.5),
        v: rand(0.12, 0.3),
    }))
}

function freshWorld() {
    return {
        y: GY,
        vy: 0,
        grounded: true,
        jumps: 0,
        tilt: 0,
        runPhase: 0,
        dist: 0,
        pages: 0,
        speed: 5,
        obstacles: [],
        pickups: [],
        particles: [],
        popups: [],
        buildings: makeBuildings(),
        clouds: makeClouds(),
        nextSpawn: 520,
        nextPickup: 300,
        shake: 0,
        flash: 0,
        celebrate: 0,
    }
}

/* ————— drawing ————— */

function drawHope(ctx, x, feetY, phase, grounded, tilt) {
    ctx.save()
    ctx.translate(x, feetY)
    ctx.rotate(tilt)

    const swing = grounded ? Math.sin(phase) : 0.35
    const liftA = grounded ? Math.max(0, Math.cos(phase)) * 4 : 2
    const liftB = grounded ? Math.max(0, Math.cos(phase + Math.PI)) * 4 : 5

    /* legs */
    ctx.lineCap = 'round'
    ctx.strokeStyle = INK
    ctx.lineWidth = 5.5
    ctx.beginPath()
    ctx.moveTo(-6, -14)
    ctx.lineTo(-6 + swing * 8, -1 - liftA)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(6, -14)
    ctx.lineTo(6 - swing * 8, -1 - liftB)
    ctx.stroke()

    /* arms (behind body) */
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(-13, -30)
    ctx.lineTo(-16 - swing * 7, -18 + liftA * 0.6)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(13, -30)
    ctx.lineTo(16 + swing * 7, -18 - liftB * 0.4)
    ctx.stroke()
    ctx.fillStyle = PAPER_CARD
    ctx.beginPath()
    ctx.arc(-16 - swing * 7, -18 + liftA * 0.6, 3.4, 0, Math.PI * 2)
    ctx.arc(16 + swing * 7, -18 - liftB * 0.4, 3.4, 0, Math.PI * 2)
    ctx.fill()

    /* suit body */
    rr(ctx, -14, -38, 28, 26, 6)
    ctx.fillStyle = INK_SOFT
    ctx.fill()
    /* shirt wedge + lapels */
    ctx.beginPath()
    ctx.moveTo(-6, -38)
    ctx.lineTo(6, -38)
    ctx.lineTo(0, -24)
    ctx.closePath()
    ctx.fillStyle = PAPER_CARD
    ctx.fill()
    ctx.fillStyle = '#100e0a'
    ctx.beginPath()
    ctx.moveTo(-14, -38)
    ctx.lineTo(-6, -38)
    ctx.lineTo(0, -24)
    ctx.lineTo(-8, -16)
    ctx.lineTo(-14, -22)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(14, -38)
    ctx.lineTo(6, -38)
    ctx.lineTo(0, -24)
    ctx.lineTo(8, -16)
    ctx.lineTo(14, -22)
    ctx.closePath()
    ctx.fill()
    /* tie */
    ctx.fillStyle = ACCENT_DARK
    ctx.beginPath()
    ctx.moveTo(-3, -37)
    ctx.lineTo(3, -37)
    ctx.lineTo(2, -32)
    ctx.lineTo(-2, -32)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = ACCENT
    ctx.beginPath()
    ctx.moveTo(-2, -32)
    ctx.lineTo(2, -32)
    ctx.lineTo(3, -18)
    ctx.lineTo(0, -14)
    ctx.lineTo(-3, -18)
    ctx.closePath()
    ctx.fill()

    /* head */
    rr(ctx, -17, -64, 34, 28, 9)
    ctx.fillStyle = PAPER_CARD
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = INK
    ctx.stroke()
    /* hair swoosh */
    ctx.save()
    rr(ctx, -17, -64, 34, 28, 9)
    ctx.clip()
    ctx.fillStyle = INK
    ctx.beginPath()
    ctx.moveTo(-17, -54)
    ctx.quadraticCurveTo(0, -70, 17, -54)
    ctx.lineTo(17, -64)
    ctx.quadraticCurveTo(0, -74, -17, -64)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
    /* face screen */
    rr(ctx, -12, -58, 24, 17, 5)
    ctx.fillStyle = INK
    ctx.fill()
    /* brows + happy arc eyes + smile */
    ctx.strokeStyle = PAPER
    ctx.lineWidth = 1.8
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(-9, -52)
    ctx.lineTo(-3, -53)
    ctx.moveTo(3, -53)
    ctx.lineTo(9, -52)
    ctx.stroke()
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(-6, -47, 3.1, Math.PI, 0)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(6, -47, 3.1, Math.PI, 0)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, -45, 3.4, Math.PI * 0.15, Math.PI * 0.85)
    ctx.stroke()
    /* blush */
    ctx.fillStyle = 'rgba(228,87,46,0.55)'
    ctx.beginPath()
    ctx.ellipse(-9, -44, 2.6, 1.6, 0, 0, Math.PI * 2)
    ctx.ellipse(9, -44, 2.6, 1.6, 0, 0, Math.PI * 2)
    ctx.fill()

    /* antenna */
    ctx.strokeStyle = INK
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.moveTo(0, -64)
    ctx.lineTo(0, -71)
    ctx.stroke()
    ctx.fillStyle = ACCENT
    ctx.beginPath()
    ctx.arc(0, -73.5, 3.4, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 1.2
    ctx.stroke()

    ctx.restore()
}

function drawCrate(ctx, ob) {
    const { x, w, h } = ob
    const y = GY - h
    rr(ctx, x, y, w, h, 5)
    ctx.fillStyle = INK_SOFT
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = INK
    ctx.stroke()
    /* top face */
    ctx.beginPath()
    ctx.moveTo(x + 3, y + 8)
    ctx.lineTo(x + w - 3, y + 8)
    ctx.strokeStyle = 'rgba(246,241,231,0.35)'
    ctx.lineWidth = 2
    ctx.stroke()
    /* orange hazard stripe */
    ctx.save()
    rr(ctx, x, y, w, h, 5)
    ctx.clip()
    ctx.fillStyle = ACCENT
    ctx.beginPath()
    ctx.moveTo(x, y + h * 0.62)
    ctx.lineTo(x + w, y + h * 0.38)
    ctx.lineTo(x + w, y + h * 0.56)
    ctx.lineTo(x, y + h * 0.8)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
    /* rivets */
    ctx.fillStyle = PAPER
    for (const [rx, ry] of [[x + 6, y + 6], [x + w - 6, y + 6], [x + 6, y + h - 6], [x + w - 6, y + h - 6]]) {
        ctx.beginPath()
        ctx.arc(rx, ry, 1.8, 0, Math.PI * 2)
        ctx.fill()
    }
}

function drawPage(ctx, p, t) {
    const bob = Math.sin(t * 0.06 + p.phase) * 4
    ctx.save()
    ctx.translate(p.x, p.y + bob)
    ctx.rotate(Math.sin(t * 0.05 + p.phase) * 0.22)
    rr(ctx, -8, -11, 16, 22, 2)
    ctx.fillStyle = PAPER_CARD
    ctx.fill()
    ctx.lineWidth = 1.6
    ctx.strokeStyle = INK
    ctx.stroke()
    ctx.fillStyle = ACCENT
    ctx.beginPath()
    ctx.moveTo(2, -11)
    ctx.lineTo(8, -5)
    ctx.lineTo(2, -5)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = 'rgba(23,21,15,0.55)'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(-4, -1)
    ctx.lineTo(4, -1)
    ctx.moveTo(-4, 3.5)
    ctx.lineTo(4, 3.5)
    ctx.moveTo(-4, 8)
    ctx.lineTo(1.5, 8)
    ctx.stroke()
    ctx.restore()
}

function drawScene(ctx, g, t, attractSpeed) {
    /* sky */
    const grad = ctx.createLinearGradient(0, 0, 0, GY)
    grad.addColorStop(0, '#fdfaf2')
    grad.addColorStop(1, PAPER_2)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, W, H)

    /* sun */
    ctx.fillStyle = ACCENT
    ctx.beginPath()
    ctx.arc(822, 66, 30, 0, Math.PI * 2)
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = INK
    ctx.stroke()

    /* clouds */
    ctx.fillStyle = 'rgba(255,253,247,0.85)'
    for (const c of g.clouds) {
        ctx.beginPath()
        ctx.ellipse(c.x, c.y, 34 * c.s, 11 * c.s, 0, 0, Math.PI * 2)
        ctx.ellipse(c.x - 22 * c.s, c.y + 4 * c.s, 22 * c.s, 8 * c.s, 0, 0, Math.PI * 2)
        ctx.ellipse(c.x + 24 * c.s, c.y + 4 * c.s, 24 * c.s, 9 * c.s, 0, 0, Math.PI * 2)
        ctx.fill()
    }

    /* skyline */
    ctx.fillStyle = '#e7dcc0'
    for (const b of g.buildings) {
        ctx.fillRect(b.x, GY - b.h, b.w, b.h)
    }
    ctx.fillStyle = 'rgba(23,21,15,0.28)'
    for (const b of g.buildings) {
        const cols = Math.max(2, Math.floor(b.w / 18))
        const rows = Math.max(2, Math.floor(b.h / 24))
        for (let i = 0; i < b.windows; i++) {
            const wx = b.x + 6 + (i % cols) * ((b.w - 12) / cols)
            const wy = GY - b.h + 10 + Math.floor(i / cols) * ((b.h - 18) / rows)
            ctx.fillRect(wx, wy, 5, 7)
        }
    }

    /* ground */
    ctx.fillStyle = PAPER_2
    ctx.fillRect(0, GY, W, H - GY)
    ctx.fillStyle = LINE
    ctx.fillRect(0, GY + 22, W, 2)
    ctx.fillStyle = INK
    ctx.fillRect(0, GY, W, 3)
    ctx.fillStyle = 'rgba(23,21,15,0.35)'
    const dashOff = g.dist % 46
    for (let x = -dashOff; x < W; x += 46) {
        ctx.fillRect(x, GY + 34, 20, 3)
    }

    /* pickups + obstacles */
    for (const p of g.pickups) drawPage(ctx, p, t)
    for (const ob of g.obstacles) drawCrate(ctx, ob)

    /* landing/run dust behind player */
    for (const pt of g.particles) {
        ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1)
        ctx.fillStyle = pt.color
        ctx.beginPath()
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2)
        ctx.fill()
    }
    ctx.globalAlpha = 1

    /* player shadow */
    const airH = clamp((GY - g.y) / 180, 0, 1)
    ctx.fillStyle = `rgba(23,21,15,${0.22 - airH * 0.12})`
    ctx.beginPath()
    ctx.ellipse(PLAYER_X, GY + 7, 20 - airH * 7, 4.5, 0, 0, Math.PI * 2)
    ctx.fill()

    drawHope(ctx, PLAYER_X, g.y, g.runPhase, g.grounded, g.tilt)

    /* score popups */
    ctx.font = '700 17px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    for (const p of g.popups) {
        ctx.globalAlpha = clamp(p.life / 45, 0, 1)
        ctx.fillStyle = ACCENT_DARK
        ctx.fillText(p.text, p.x, p.y)
    }
    ctx.globalAlpha = 1

    void attractSpeed
}

/* ————— component ————— */

export default function HopeGame({ standalone = false }) {
    const revealRef = useScrollReveal()
    const canvasRef = useRef(null)
    const frameRef = useRef(null)
    const worldRef = useRef(freshWorld())
    const rafRef = useRef(null)
    const audioRef = useRef(null)
    const phaseRef = useRef('idle')
    const soundRef = useRef(true)

    const [phase, setPhase] = useState('idle')
    const [score, setScore] = useState(0)
    const [pages, setPages] = useState(0)
    const [soundOn, setSoundOn] = useState(true)
    const [isNewBest, setIsNewBest] = useState(false)
    const [best, setBest] = useState(() => {
        try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 }
    })

    const setPhaseBoth = useCallback((p) => {
        phaseRef.current = p
        setPhase(p)
    }, [])

    /* ——— tiny synth sounds ——— */
    const tone = useCallback((f1, f2, dur, type = 'square', vol = 0.035, delay = 0) => {
        if (!soundRef.current) return
        try {
            if (!audioRef.current) {
                const AC = window.AudioContext || window.webkitAudioContext
                if (!AC) return
                audioRef.current = new AC()
            }
            const ac = audioRef.current
            if (ac.state === 'suspended') ac.resume()
            const t0 = ac.currentTime + delay
            const osc = ac.createOscillator()
            const gain = ac.createGain()
            osc.type = type
            osc.frequency.setValueAtTime(f1, t0)
            osc.frequency.exponentialRampToValueAtTime(Math.max(f2, 1), t0 + dur)
            gain.gain.setValueAtTime(vol, t0)
            gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur)
            osc.connect(gain).connect(ac.destination)
            osc.start(t0)
            osc.stop(t0 + dur + 0.02)
        } catch { /* audio unavailable — game continues silently */ }
    }, [])

    const sfxJump = useCallback((second) => tone(second ? 640 : 460, second ? 1020 : 800, 0.1, 'square', 0.03), [tone])
    const sfxCollect = useCallback(() => { tone(880, 880, 0.07, 'sine', 0.05); tone(1318, 1318, 0.09, 'sine', 0.045, 0.06) }, [tone])
    const sfxCrash = useCallback(() => tone(240, 55, 0.32, 'sawtooth', 0.07), [tone])

    /* ——— game actions ——— */
    const burst = useCallback((x, y, n, color, speed = 3.2, up = -2) => {
        const g = worldRef.current
        for (let i = 0; i < n; i++) {
            g.particles.push({
                x, y,
                vx: rand(-speed, speed),
                vy: rand(up - 1.5, up + 1),
                r: rand(1.6, 3.6),
                life: rand(22, 42),
                maxLife: 42,
                color,
            })
        }
    }, [])

    const jump = useCallback(() => {
        const g = worldRef.current
        if (phaseRef.current !== 'playing') return
        if (g.grounded || g.jumps < 2) {
            const second = !g.grounded
            g.vy = second ? -11.6 : -13.4
            g.grounded = false
            g.jumps += 1
            burst(PLAYER_X, g.y, second ? 10 : 6, 'rgba(23,21,15,0.55)', 2.2, -0.6)
            sfxJump(second)
        }
    }, [burst, sfxJump])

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
        g.shake = 11
        g.flash = 0.55
        burst(PLAYER_X, g.y - 30, 26, ACCENT, 4, -2.5)
        burst(PLAYER_X, g.y - 30, 14, INK, 3, -2)
        sfxCrash()
        const finalScore = Math.floor(g.dist / 25) + g.pages * 25
        setScore(finalScore)
        setBest((prev) => {
            if (finalScore > prev) {
                setIsNewBest(true)
                try { localStorage.setItem(BEST_KEY, String(finalScore)) } catch { /* ignore */ }
                return finalScore
            }
            return prev
        })
        setPhaseBoth('over')
    }, [burst, sfxCrash, setPhaseBoth])

    /* ——— main loop ——— */
    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        canvas.width = W * dpr
        canvas.height = H * dpr

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        let last = performance.now()
        let frame = 0

        const spawnObstacle = (g) => {
            const tall = Math.random() < 0.3
            const wide = Math.random() < 0.28
            g.obstacles.push({
                x: W + 60,
                w: wide ? 58 : 34,
                h: tall ? rand(52, 66) : rand(32, 48),
            })
            const speedFactor = clamp(g.speed / 5, 1, 2.1)
            g.nextSpawn = rand(300, 460) + (wide ? 120 : 0) * speedFactor
        }

        const spawnPickups = (g) => {
            const pattern = Math.random()
            const baseY = pattern < 0.45 ? GY - rand(95, 135) : GY - rand(150, 185)
            const n = pattern < 0.45 ? 4 : 3
            for (let i = 0; i < n; i++) {
                g.pickups.push({
                    x: W + 60 + i * 52,
                    y: baseY - Math.sin((i / Math.max(n - 1, 1)) * Math.PI) * 26,
                    phase: rand(0, Math.PI * 2),
                })
            }
            g.nextPickup = rand(420, 760)
        }

        const step = (dtMs) => {
            const g = worldRef.current
            const ph = phaseRef.current
            const dtF = clamp(dtMs / 16.667, 0, 2)
            const t = performance.now()

            if (ph === 'playing') {
                g.speed = Math.min(11.5, 5 + g.dist * 0.00035)
                const s = g.speed * dtF
                g.dist += s
                g.runPhase += dtF * g.speed * 0.055

                /* physics */
                const prevVy = g.vy
                g.vy += 0.62 * dtF
                g.y += g.vy * dtF
                if (g.y >= GY) {
                    if (!g.grounded && prevVy > 7) burst(PLAYER_X, GY, 8, 'rgba(23,21,15,0.5)', 2, -0.8)
                    g.y = GY
                    g.vy = 0
                    g.grounded = true
                    g.jumps = 0
                }
                const targetTilt = g.grounded ? 0 : clamp(g.vy * 0.011, -0.16, 0.22)
                g.tilt += (targetTilt - g.tilt) * 0.18

                /* spawns */
                g.nextSpawn -= s
                g.nextPickup -= s
                if (g.nextSpawn <= 0) spawnObstacle(g)
                if (g.nextPickup <= 0) spawnPickups(g)

                /* move world */
                for (const ob of g.obstacles) ob.x -= s
                g.obstacles = g.obstacles.filter((o) => o.x + o.w > -30)
                for (const p of g.pickups) p.x -= s
                g.pickups = g.pickups.filter((p) => p.x > -30)

                /* collisions (forgiving hitboxes) */
                const px1 = PLAYER_X - 13, px2 = PLAYER_X + 13
                const py1 = g.y - 56, py2 = g.y - 4
                for (const ob of g.obstacles) {
                    if (px2 - 5 > ob.x + 4 && px1 + 5 < ob.x + ob.w - 4 && py2 > GY - ob.h + 6 && py1 < GY) {
                        crash()
                        break
                    }
                }
                if (phaseRef.current === 'playing') {
                    for (let i = g.pickups.length - 1; i >= 0; i--) {
                        const p = g.pickups[i]
                        if (Math.abs(p.x - PLAYER_X) < 27 && p.y > py1 - 10 && p.y < py2 + 12) {
                            g.pickups.splice(i, 1)
                            g.pages += 1
                            setPages(g.pages)
                            g.popups.push({ x: p.x, y: p.y - 18, text: '+25', life: 45 })
                            burst(p.x, p.y, 9, ACCENT, 2.4, -1.2)
                            sfxCollect()
                        }
                    }
                }

                /* score sync (throttled) */
                if (frame % 5 === 0) setScore(Math.floor(g.dist / 25) + g.pages * 25)
            } else if (ph === 'idle') {
                g.runPhase += dtF * 0.4
                if (frame % 22 === 0) burst(PLAYER_X - 8, GY - 2, 1, 'rgba(23,21,15,0.4)', 1, -0.4)
                for (const b of g.buildings) { b.x -= 1.1 * dtF; if (b.x + b.w < -30) { b.x = W + 10; b.h = rand(70, 175) } }
                for (const c of g.clouds) { c.x -= c.v * dtF; if (c.x < -90) c.x = W + 60 }
            }

            if (ph === 'playing' || ph === 'idle') {
                const bs = ph === 'playing' ? g.speed * 0.28 * dtF : 0
                if (bs) {
                    for (const b of g.buildings) { b.x -= bs; if (b.x + b.w < -30) { b.x = W + 10; b.h = rand(70, 175) } }
                    for (const c of g.clouds) { c.x -= c.v * dtF * 2; if (c.x < -90) c.x = W + 60 }
                }
            }

            /* particles + popups always tick (except paused) */
            if (ph !== 'paused') {
                for (const pt of g.particles) {
                    pt.x += pt.vx * dtF
                    pt.y += pt.vy * dtF
                    pt.vy += 0.12 * dtF
                    pt.life -= dtF
                }
                g.particles = g.particles.filter((p) => p.life > 0)
                for (const p of g.popups) { p.y -= 0.8 * dtF; p.life -= dtF }
                g.popups = g.popups.filter((p) => p.life > 0)
            }

            if (g.shake > 0.2) g.shake *= Math.pow(0.88, dtF)
            else g.shake = 0
            if (g.flash > 0) g.flash = Math.max(0, g.flash - dtF * 0.03)

            /* draw */
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
            if (g.shake > 0 && !reduced) {
                ctx.translate(rand(-g.shake, g.shake) * 0.5, rand(-g.shake, g.shake) * 0.35)
            }
            drawScene(ctx, g, t, ph === 'idle')
            if (g.flash > 0 && !reduced) {
                ctx.fillStyle = `rgba(228,87,46,${g.flash * 0.35})`
                ctx.fillRect(-20, -20, W + 40, H + 40)
            }
        }

        const loop = (now) => {
            const dt = now - last
            last = now
            frame += 1
            step(Math.min(dt, 50))
            rafRef.current = requestAnimationFrame(loop)
        }
        rafRef.current = requestAnimationFrame(loop)

        return () => cancelAnimationFrame(rafRef.current)
    }, [crash, burst, sfxCollect])

    /* ——— input ——— */
    useEffect(() => {
        const onKey = (e) => {
            const code = e.code
            const inFrame = frameRef.current?.contains(document.activeElement)
            if (phaseRef.current === 'playing') {
                if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
                    e.preventDefault()
                    jump()
                } else if (code === 'KeyP' || code === 'Escape') {
                    togglePause()
                }
            } else if (inFrame) {
                if (code === 'Space' || code === 'Enter' || code === 'ArrowUp' || code === 'KeyW') {
                    e.preventDefault()
                    if (phaseRef.current === 'idle' || phaseRef.current === 'over') startGame()
                    else if (phaseRef.current === 'paused') togglePause()
                } else if (code === 'KeyP' && phaseRef.current === 'paused') {
                    togglePause()
                }
            }
        }
        window.addEventListener('keydown', onKey)
        const onVis = () => {
            if (document.hidden && phaseRef.current === 'playing') setPhaseBoth('paused')
        }
        document.addEventListener('visibilitychange', onVis)
        return () => {
            window.removeEventListener('keydown', onKey)
            document.removeEventListener('visibilitychange', onVis)
        }
    }, [jump, startGame, togglePause, setPhaseBoth])

    const onFramePointerDown = (e) => {
        if (e.target.closest('button')) return
        if (phaseRef.current === 'playing') jump()
        else if (phaseRef.current === 'idle') startGame()
    }

    const toggleSound = () => {
        const next = !soundOn
        setSoundOn(next)
        soundRef.current = next
    }

    const mainLabel = phase === 'idle' ? 'Start running' : phase === 'playing' ? 'Pause' : phase === 'paused' ? 'Resume' : 'Play again'

    const shell = (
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
                            <button
                                type="button"
                                className="btn secondary game-sound-btn"
                                onClick={toggleSound}
                                aria-pressed={soundOn}
                            >
                                {soundOn ? 'Sound on' : 'Sound off'}
                            </button>
                            <button
                                type="button"
                                className="btn primary"
                                onPointerDown={(e) => e.stopPropagation()}
                                onClick={() => {
                                    if (phase === 'playing' || phase === 'paused') togglePause()
                                    else startGame()
                                }}
                            >
                                {mainLabel}
                            </button>
                        </div>
                    </div>

                    <div
                        className="game-frame"
                        ref={frameRef}
                        tabIndex={0}
                        role="application"
                        aria-label="Hope Runner game. Press Space, W or the up arrow to jump, twice for a double jump. P pauses."
                        onPointerDown={onFramePointerDown}
                        onClick={onFramePointerDown}
                    >
                        <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />
                        {phase === 'idle' && (
                            <div className="game-overlay">
                                <p className="game-overlay-eyebrow">Tap, click or press Space twice to double-jump</p>
                                <h3 className="game-overlay-title">Ready to run?</h3>
                                <p className="game-overlay-text">Collect the orange pages. Dodge the ink crates. How far can Hope’s little legs go?</p>
                                <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                                    Start running →
                                </button>
                            </div>
                        )}
                        {phase === 'paused' && (
                            <div className="game-overlay">
                                <h3 className="game-overlay-title">Paused</h3>
                                <p className="game-overlay-text">Hope is catching his breath.</p>
                                <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={togglePause}>
                                    Resume →
                                </button>
                            </div>
                        )}
                        {phase === 'over' && (
                            <div className="game-overlay">
                                <p className="game-overlay-eyebrow">{isNewBest ? '★ New best score!' : 'Hope tripped on a crate'}</p>
                                <h3 className="game-overlay-title">Game over</h3>
                                <p className="game-overlay-text">
                                    Score <strong>{score}</strong> · Best <strong>{best}</strong> · Pages collected <strong>{pages}</strong>
                                </p>
                                <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                                    Run again →
                                </button>
                            </div>
                        )}
                    </div>

                    <p className="game-hint">
                        <span><kbd>Space</kbd> / <kbd>↑</kbd> / <kbd>W</kbd> or tap — jump (twice = double jump)</span>
                        <span><kbd>P</kbd> — pause</span>
                        <span>Pages +25 · Crates = ouch</span>
                    </p>
                </div>
    )

    if (standalone) return shell

    return (
        <section id="game" ref={revealRef}>
            <div className="wrap">
                <div className="sec-head">
                    <span className="sec-index">06</span>
                    <div>
                        <p className="sec-eyebrow">Game</p>
                        <h2>Take a break</h2>
                    </div>
                    <p className="sec-note">Hope, in his suit, on the run. Pages are points. Crates are not.</p>
                </div>
                {shell}
            </div>
        </section>
    )
}
