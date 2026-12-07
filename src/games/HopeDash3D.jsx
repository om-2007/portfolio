import { useEffect, useRef, useState, useCallback } from 'react'
import * as THREE from 'three'
import { makeTone, rand, clamp, readBest, writeBest } from './sound'
import FullscreenButton from './FullscreenButton'

/* Hope Dash 3D — lane-switching endless runner in Three.js.
   ←/→ switch lanes · ↑/Space jump · ↓ slide · swipe on touch. */

const BEST_KEY = 'hope-dash-3d-best'
const LANES = [-2.2, 0, 2.2]
const PAGE_Y = '#fffdf7'

function makeFaceTexture() {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 256
    const ctx = c.getContext('2d')
    ctx.fillStyle = '#17150f'
    ctx.fillRect(0, 0, 256, 256)
    ctx.strokeStyle = '#f6f1e7'
    ctx.lineCap = 'round'
    ctx.lineWidth = 13
    /* brows */
    ctx.beginPath()
    ctx.moveTo(52, 92)
    ctx.lineTo(96, 82)
    ctx.moveTo(160, 82)
    ctx.lineTo(204, 92)
    ctx.stroke()
    /* happy arc eyes */
    ctx.lineWidth = 15
    ctx.beginPath()
    ctx.arc(78, 138, 24, Math.PI, 0)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(178, 138, 24, Math.PI, 0)
    ctx.stroke()
    /* smile */
    ctx.beginPath()
    ctx.arc(128, 172, 26, Math.PI * 0.15, Math.PI * 0.85)
    ctx.stroke()
    /* blush */
    ctx.fillStyle = 'rgba(228,87,46,0.65)'
    ctx.beginPath()
    ctx.ellipse(52, 168, 17, 10, 0, 0, Math.PI * 2)
    ctx.ellipse(204, 168, 17, 10, 0, 0, Math.PI * 2)
    ctx.fill()
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    return tex
}

export default function HopeDash3D() {
    const canvasRef = useRef(null)
    const frameRef = useRef(null)
    const rafRef = useRef(null)
    const audioRef = useRef(null)
    const phaseRef = useRef('idle')
    const soundRef = useRef(true)
    const touchRef = useRef(null)

    const [phase, setPhase] = useState('idle')
    const [score, setScore] = useState(0)
    const [pages, setPages] = useState(0)
    const [soundOn, setSoundOn] = useState(true)
    const [isNewBest, setIsNewBest] = useState(false)
    const [best, setBest] = useState(() => readBest(BEST_KEY))

    const tone = useCallback(makeTone(audioRef, soundRef), [])
    const sfxJump = useCallback(() => tone(480, 860, 0.1, 'square', 0.03), [tone])
    const sfxSlide = useCallback(() => tone(700, 260, 0.14, 'sine', 0.035), [tone])
    const sfxSwitch = useCallback(() => tone(320, 560, 0.07, 'sine', 0.03), [tone])
    const sfxCollect = useCallback(() => { tone(880, 880, 0.07, 'sine', 0.045); tone(1318, 1318, 0.09, 'sine', 0.04, 0.06) }, [tone])
    const sfxCrash = useCallback(() => { tone(240, 55, 0.32, 'sawtooth', 0.07); tone(140, 40, 0.3, 'square', 0.05, 0.03) }, [tone])

    const setPhaseBoth = useCallback((p) => { phaseRef.current = p; setPhase(p) }, [])

    /* mutable game world (refs only, updated in the RAF loop) */
    const worldRef = useRef(null)
    if (!worldRef.current) {
        worldRef.current = {
            lane: 1, x: 0, y: 0, vy: 0, grounded: true, slideT: 0,
            runPhase: 0, speed: 14, dist: 0, pages: 0, score: 0,
            obstacles: [], pickups: [], sinceSpawn: 30, sincePickup: 12,
            shake: 0, fallT: 0, time: 0,
        }
    }
    const threeRef = useRef(null)

    const resetWorld = useCallback(() => {
        const g = worldRef.current
        g.lane = 1; g.x = 0; g.y = 0; g.vy = 0; g.grounded = true; g.slideT = 0
        g.speed = 14; g.dist = 0; g.pages = 0; g.score = 0
        g.sinceSpawn = 34; g.sincePickup = 16; g.shake = 0; g.fallT = 0
        /* clear spawned meshes */
        const t = threeRef.current
        if (t) {
            for (const o of g.obstacles) t.scene.remove(o.mesh)
            for (const p of g.pickups) t.scene.remove(p.mesh)
        }
        g.obstacles = []
        g.pickups = []
    }, [])

    const startGame = useCallback(() => {
        resetWorld()
        setScore(0)
        setPages(0)
        setIsNewBest(false)
        setPhaseBoth('playing')
        frameRef.current?.focus({ preventScroll: true })
    }, [resetWorld, setPhaseBoth])

    const togglePause = useCallback(() => {
        if (phaseRef.current === 'playing') setPhaseBoth('paused')
        else if (phaseRef.current === 'paused') setPhaseBoth('playing')
    }, [setPhaseBoth])

    const doJump = useCallback(() => {
        const g = worldRef.current
        if (phaseRef.current !== 'playing' || !g.grounded) return
        g.vy = 11.5
        g.grounded = false
        g.slideT = 0
        sfxJump()
    }, [sfxJump])

    const doSlide = useCallback(() => {
        const g = worldRef.current
        if (phaseRef.current !== 'playing') return
        if (!g.grounded) { g.vy = -22 } /* fast-fall slam */
        g.slideT = 0.72
        sfxSlide()
    }, [sfxSlide])

    const doSwitch = useCallback((dir) => {
        const g = worldRef.current
        if (phaseRef.current !== 'playing') return
        const next = clamp(g.lane + dir, 0, 2)
        if (next !== g.lane) { g.lane = next; sfxSwitch() }
    }, [sfxSwitch])

    const finish = useCallback(() => {
        const g = worldRef.current
        sfxCrash()
        setScore(g.score)
        setPages(g.pages)
        setBest((prev) => {
            if (g.score > prev) {
                setIsNewBest(true)
                writeBest(BEST_KEY, g.score)
                return g.score
            }
            return prev
        })
        setPhaseBoth('over')
    }, [sfxCrash, setPhaseBoth])

    useEffect(() => {
        const canvas = canvasRef.current
        const frame = frameRef.current
        if (!canvas || !frame) return

        const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
        renderer.shadowMap.enabled = true
        renderer.shadowMap.type = THREE.PCFSoftShadowMap

        const scene = new THREE.Scene()
        scene.background = new THREE.Color('#f7efdb')
        scene.fog = new THREE.Fog('#f3ead3', 26, 92)

        const camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.1, 220)
        camera.position.set(0, 3.6, 8.2)

        const hemi = new THREE.HemisphereLight('#fffdf7', '#d9cdb2', 1.5)
        scene.add(hemi)
        const sun = new THREE.DirectionalLight('#fff3dd', 2.1)
        sun.position.set(9, 16, 7)
        sun.castShadow = true
        sun.shadow.mapSize.set(1024, 1024)
        sun.shadow.camera.left = -14
        sun.shadow.camera.right = 14
        sun.shadow.camera.top = 14
        sun.shadow.camera.bottom = -6
        sun.shadow.camera.far = 50
        scene.add(sun)

        const mat = (color, rough = 0.85) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 })

        /* ground + road */
        const vergeGeo = new THREE.BoxGeometry(30, 0.1, 220)
        const vergeMat = mat('#efe7d6')
        for (const sx of [-1, 1]) {
            const v = new THREE.Mesh(vergeGeo, vergeMat)
            v.position.set(sx * (3.4 + 15), -0.06, -100)
            v.receiveShadow = true
            scene.add(v)
        }
        const road = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.12, 220), mat('#26231d', 0.95))
        road.position.set(0, -0.05, -100)
        road.receiveShadow = true
        scene.add(road)
        /* lane dashes */
        const dashGeo = new THREE.BoxGeometry(0.16, 0.04, 2.4)
        const dashMat = new THREE.MeshBasicMaterial({ color: '#f6f1e7' })
        const dashes = []
        for (const lx of [-1.1, 1.1]) {
            for (let i = 0; i < 16; i++) {
                const d = new THREE.Mesh(dashGeo, dashMat)
                d.position.set(lx, 0.03, 8 - i * 8)
                scene.add(d)
                dashes.push(d)
            }
        }
        /* edge lines */
        const edgeGeo = new THREE.BoxGeometry(0.14, 0.04, 220)
        const edgeMat = new THREE.MeshBasicMaterial({ color: '#e4572e' })
        for (const ex of [-3.25, 3.25]) {
            const e = new THREE.Mesh(edgeGeo, edgeMat)
            e.position.set(ex, 0.03, -100)
            scene.add(e)
        }

        /* sun disc + clouds */
        const sunDisc = new THREE.Mesh(
            new THREE.CircleGeometry(6, 32),
            new THREE.MeshBasicMaterial({ color: '#e4572e', fog: false })
        )
        sunDisc.position.set(15, 11, -96)
        scene.add(sunDisc)
        const cloudMat = new THREE.MeshBasicMaterial({ color: '#fffdf7', fog: false, transparent: true, opacity: 0.9 })
        const clouds = []
        for (let i = 0; i < 6; i++) {
            const grp = new THREE.Group()
            for (let j = 0; j < 3; j++) {
                const s = new THREE.Mesh(new THREE.SphereGeometry(rand(1.2, 2.2), 10, 8), cloudMat)
                s.position.set(j * 2.2 - 2.2, rand(-0.3, 0.3), 0)
                s.scale.y = 0.55
                grp.add(s)
            }
            grp.position.set(rand(-26, 26), rand(7, 13), rand(-85, -45))
            scene.add(grp)
            clouds.push(grp)
        }

        /* buildings on both verges */
        const buildingMats = ['#e7dcc0', '#ddd3bf', '#cfc3a5', '#221f19'].map((c) => mat(c))
        const buildings = []
        const bGeo = new THREE.BoxGeometry(1, 1, 1)
        for (let i = 0; i < 26; i++) {
            const side = i % 2 === 0 ? -1 : 1
            const w = rand(2.2, 4.2)
            const h = rand(2.5, 9)
            const m = new THREE.Mesh(bGeo, buildingMats[Math.floor(rand(0, buildingMats.length))])
            m.scale.set(w, h, rand(2, 3.4))
            m.position.set(side * rand(8, 17), h / 2, 10 - i * 4.4)
            m.castShadow = true
            scene.add(m)
            buildings.push(m)
        }

        /* ----- Hope (low-poly, front-facing) ----- */
        const hope = new THREE.Group()
        const inkMat = mat('#221f19')
        const creamMat = mat('#fffdf7')
        const orangeMat = mat('#e4572e')
        const darkMat = mat('#bc3f12')
        const legL = new THREE.Group(); legL.position.set(-0.15, 0.62, 0)
        const legR = new THREE.Group(); legR.position.set(0.15, 0.62, 0)
        for (const [leg] of [[legL], [legR]]) {
            const limb = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.58, 0.19), inkMat)
            limb.position.y = -0.27
            limb.castShadow = true
            leg.add(limb)
            const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.1, 0.3), orangeMat)
            shoe.position.set(0, -0.55, 0.05)
            shoe.castShadow = true
            leg.add(shoe)
            hope.add(leg)
        }
        const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.74, 0.4), inkMat)
        bodyMesh.position.y = 0.98
        bodyMesh.castShadow = true
        hope.add(bodyMesh)
        const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.42, 0.03), creamMat)
        shirt.position.set(0, 1.12, 0.21)
        hope.add(shirt)
        const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.04), darkMat)
        tieKnot.position.set(0, 1.28, 0.23)
        hope.add(tieKnot)
        const tieBlade = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.42, 0.04), orangeMat)
        tieBlade.position.set(0, 1.0, 0.23)
        hope.add(tieBlade)
        const armL = new THREE.Group(); armL.position.set(-0.41, 1.26, 0)
        const armR = new THREE.Group(); armR.position.set(0.41, 1.26, 0)
        for (const arm of [armL, armR]) {
            const limb = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.56, 0.17), inkMat)
            limb.position.y = -0.26
            limb.castShadow = true
            arm.add(limb)
            const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), creamMat)
            hand.position.y = -0.56
            arm.add(hand)
            hope.add(arm)
        }
        const headGrp = new THREE.Group()
        headGrp.position.y = 1.68
        const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.6, 0.6), creamMat)
        headMesh.castShadow = true
        headGrp.add(headMesh)
        const hair = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.16, 0.62), mat('#17150f'))
        hair.position.set(0, 0.24, 0.02)
        headGrp.add(hair)
        const face = new THREE.Mesh(
            new THREE.PlaneGeometry(0.5, 0.42),
            new THREE.MeshBasicMaterial({ map: makeFaceTexture() })
        )
        face.position.set(0, -0.03, 0.305)
        headGrp.add(face)
        const antennaStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.24, 8), inkMat)
        antennaStem.position.set(0.18, 0.42, 0)
        headGrp.add(antennaStem)
        const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), orangeMat)
        antennaTip.position.set(0.18, 0.56, 0)
        headGrp.add(antennaTip)
        hope.add(headGrp)
        scene.add(hope)

        /* ----- shared geos/materials for obstacles & pages ----- */
        const crateGeo = new THREE.BoxGeometry(1.6, 1.6, 1.1)
        const crateMat = mat('#221f19')
        const stripeGeo = new THREE.BoxGeometry(1.62, 0.34, 1.12)
        const tallGeo = new THREE.BoxGeometry(1.7, 3.2, 1.1)
        const postGeo = new THREE.BoxGeometry(0.18, 2.4, 0.18)
        const plankGeo = new THREE.BoxGeometry(2.05, 0.72, 0.16)
        const pageGeo = new THREE.BoxGeometry(0.52, 0.66, 0.05)
        const pageMat = mat('#fffdf7')

        function makeCrate() {
            const grp = new THREE.Group()
            const box = new THREE.Mesh(crateGeo, crateMat)
            box.position.y = 0.8
            box.castShadow = true
            grp.add(box)
            const stripe = new THREE.Mesh(stripeGeo, orangeMat)
            stripe.position.y = 0.95
            grp.add(stripe)
            return grp
        }
        function makeTall() {
            const grp = new THREE.Group()
            const box = new THREE.Mesh(tallGeo, mat('#17150f'))
            box.position.y = 1.6
            box.castShadow = true
            grp.add(box)
            const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.3, 1.12), orangeMat)
            stripe.position.y = 2.2
            grp.add(stripe)
            const stripe2 = stripe.clone()
            stripe2.position.y = 0.9
            grp.add(stripe2)
            return grp
        }
        function makeBarrier() {
            const grp = new THREE.Group()
            for (const px of [-0.92, 0.92]) {
                const post = new THREE.Mesh(postGeo, inkMat)
                post.position.set(px, 1.2, 0)
                post.castShadow = true
                grp.add(post)
            }
            const plank = new THREE.Mesh(plankGeo, mat('#fffdf7'))
            plank.position.y = 1.95
            plank.castShadow = true
            grp.add(plank)
            const band = new THREE.Mesh(new THREE.BoxGeometry(2.07, 0.2, 0.18), orangeMat)
            band.position.y = 1.95
            grp.add(band)
            return grp
        }
        function makePage() {
            const grp = new THREE.Group()
            const p = new THREE.Mesh(pageGeo, pageMat)
            p.castShadow = true
            grp.add(p)
            const fold = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.06), orangeMat)
            fold.position.set(0.16, 0.23, 0.005)
            fold.rotation.z = Math.PI / 4
            grp.add(fold)
            return grp
        }

        /* particles (single Points cloud) */
        const PMAX = 260
        const pPos = new Float32Array(PMAX * 3)
        const pCol = new Float32Array(PMAX * 3)
        const pVel = new Float32Array(PMAX * 3)
        const pLife = new Float32Array(PMAX)
        let pCursor = 0
        const pGeo = new THREE.BufferGeometry()
        pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3))
        pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3))
        const points = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, opacity: 0.95 }))
        points.frustumCulled = false
        scene.add(points)
        const burstColor = new THREE.Color()
        function burst(x, y, z, n, hex, speed = 3.4) {
            burstColor.set(hex)
            for (let i = 0; i < n; i++) {
                const idx = pCursor
                pCursor = (pCursor + 1) % PMAX
                pPos[idx * 3] = x
                pPos[idx * 3 + 1] = y
                pPos[idx * 3 + 2] = z
                pVel[idx * 3] = rand(-speed, speed)
                pVel[idx * 3 + 1] = rand(0.5, speed)
                pVel[idx * 3 + 2] = rand(-speed, speed)
                pCol[idx * 3] = burstColor.r
                pCol[idx * 3 + 1] = burstColor.g
                pCol[idx * 3 + 2] = burstColor.b
                pLife[idx] = rand(24, 48)
            }
        }

        threeRef.current = { scene, camera, renderer }

        function resize() {
            const w = frame.clientWidth || 960
            const h = Math.round(w * 9 / 16)
            renderer.setSize(w, h, false)
            camera.aspect = w / h
            camera.updateProjectionMatrix()
        }
        resize()
        const ro = new ResizeObserver(resize)
        ro.observe(frame)

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        let last = performance.now()
        let hudTick = 0

        const loop = (now) => {
            const dtMs = Math.min(Math.max(now - last, 0), 50)
            last = now
            const dtF = clamp(dtMs / 16.667, 0, 2)
            const g = worldRef.current
            const ph = phaseRef.current
            const dt = dtMs / 1000

            if (ph === 'playing' || ph === 'idle') {
                const spd = ph === 'idle' ? 6 : g.speed
                const move = spd * dt * (ph === 'idle' ? 0.7 : 1)
                if (ph === 'playing') {
                    g.speed = Math.min(34, 14 + g.dist * 0.006)
                    g.dist += move
                    hudTick += dtMs
                    if (hudTick > 150) {
                        hudTick = 0
                        g.score = Math.floor(g.dist / 5) + g.pages * 25
                        setScore(g.score)
                    }
                }
                g.runPhase += dtF * spd * 0.045

                /* player physics */
                if (ph === 'playing') {
                    if (!g.grounded) {
                        g.vy -= 30 * dt
                        g.y += g.vy * dt
                        if (g.y <= 0) { g.y = 0; g.vy = 0; g.grounded = true; burst(g.x, 0.15, 0, 6, '#8a8378', 1.6) }
                    }
                    if (g.slideT > 0) g.slideT -= dt
                    const targetX = LANES[g.lane]
                    g.x += (targetX - g.x) * Math.min(1, dtF * 0.28)
                }

                /* spawns */
                if (ph === 'playing') {
                    g.sinceSpawn -= move
                    g.sincePickup -= move
                    if (g.sinceSpawn <= 0) {
                        const r = Math.random()
                        const lanesUsed = new Set()
                        const spawnOne = () => {
                            let lane = Math.floor(rand(0, 3))
                            while (lanesUsed.has(lane)) lane = Math.floor(rand(0, 3))
                            lanesUsed.add(lane)
                            const roll = Math.random()
                            const type = roll < 0.48 ? 'crate' : roll < 0.78 ? 'barrier' : 'tall'
                            const mesh = type === 'crate' ? makeCrate() : type === 'barrier' ? makeBarrier() : makeTall()
                            mesh.position.set(LANES[lane], 0, -95)
                            scene.add(mesh)
                            g.obstacles.push({ mesh, lane, type, z: -95 })
                        }
                        spawnOne()
                        if (g.dist > 420 && Math.random() < 0.42) spawnOne()
                        g.sinceSpawn = rand(15, 24) * (14 / Math.max(g.speed, 14)) + 8
                        void r
                    }
                    if (g.sincePickup <= 0) {
                        const lane = Math.floor(rand(0, 3))
                        const high = Math.random() < 0.45
                        const n = 4
                        for (let i = 0; i < n; i++) {
                            const mesh = makePage()
                            const y = high ? 1.4 + Math.sin((i / (n - 1)) * Math.PI) * 1.1 : 1.05
                            mesh.position.set(LANES[lane], y, -95 - i * 3.4)
                            scene.add(mesh)
                            g.pickups.push({ mesh, y, baseY: y })
                        }
                        g.sincePickup = rand(14, 24)
                    }
                }

                /* move world */
                for (const o of g.obstacles) { o.z += move; o.mesh.position.z = o.z }
                for (const p of g.pickups) { p.mesh.position.z += move; p.mesh.rotation.y += dtF * 0.06 }
                for (const d of dashes) {
                    d.position.z += move
                    if (d.position.z > 10) d.position.z -= 128
                }
                for (const b of buildings) {
                    b.position.z += move * 0.92
                    if (b.position.z > 14) {
                        b.position.z -= 118
                        const h = rand(2.5, 9)
                        b.scale.y = h
                        b.position.y = h / 2
                    }
                }
                for (const c of clouds) {
                    c.position.z += move * 0.25
                    c.position.x += Math.sin(g.runPhase * 0.1 + c.position.z) * 0.002
                    if (c.position.z > 16) c.position.z = -90
                }

                /* collisions + pickups */
                if (ph === 'playing') {
                    const sliding = g.slideT > 0
                    let crashed = false
                    for (const o of g.obstacles) {
                        if (o.z > -1.1 && o.z < 1.1 && Math.abs(LANES[o.lane] - g.x) < 1.15) {
                            let hit = false
                            if (o.type === 'crate') hit = g.y < 1.25
                            else if (o.type === 'tall') hit = true
                            else hit = !sliding
                            if (hit) { crashed = true; break }
                        }
                    }
                    if (crashed) {
                        g.shake = reduced ? 0 : 0.5
                        burst(g.x, 1.1, 0.4, 26, '#e4572e', 4)
                        burst(g.x, 1.1, 0.4, 16, '#17150f', 3)
                        finish()
                    } else {
                        for (let i = g.pickups.length - 1; i >= 0; i--) {
                            const p = g.pickups[i]
                            const z = p.mesh.position.z
                            if (Math.abs(z) < 1.3 && Math.abs(p.mesh.position.x - g.x) < 1.25) {
                                const top = g.y + (sliding ? 1.1 : 2.0)
                                if (p.mesh.position.y > g.y - 0.2 && p.mesh.position.y < top + 0.3) {
                                    scene.remove(p.mesh)
                                    g.pickups.splice(i, 1)
                                    g.pages += 1
                                    setPages(g.pages)
                                    burst(p.mesh.position.x, p.mesh.position.y, 0.4, 9, '#e4572e', 2.4)
                                    sfxCollect()
                                }
                            }
                        }
                    }
                }

                /* cleanup passed objects */
                for (let i = g.obstacles.length - 1; i >= 0; i--) {
                    if (g.obstacles[i].z > 10) { scene.remove(g.obstacles[i].mesh); g.obstacles.splice(i, 1) }
                }
                for (let i = g.pickups.length - 1; i >= 0; i--) {
                    if (g.pickups[i].mesh.position.z > 10) { scene.remove(g.pickups[i].mesh); g.pickups.splice(i, 1) }
                }
            }

            /* pose Hope */
            const phNow = phaseRef.current
            const targetX = LANES[g.lane]
            hope.position.set(g.x, g.y, 0)
            if (phNow === 'over') {
                g.fallT = Math.min(1, g.fallT + dtF * 0.04)
                hope.rotation.x = -1.35 * g.fallT
                hope.position.y = g.y + Math.sin(g.fallT * Math.PI) * 0.12
            } else {
                hope.rotation.x = 0
            }
            const slidingNow = g.slideT > 0 && phNow === 'playing'
            const targetScaleY = slidingNow ? 0.55 : 1
            hope.scale.y += (targetScaleY - hope.scale.y) * Math.min(1, dtF * 0.3)
            hope.rotation.z = clamp((targetX - g.x) * -0.06, -0.3, 0.3)
            const swing = Math.sin(g.runPhase)
            legL.rotation.x = swing * 0.85
            legR.rotation.x = -swing * 0.85
            armL.rotation.x = -swing * 0.75 + (slidingNow ? 0.9 : 0)
            armR.rotation.x = swing * 0.75 + (slidingNow ? 0.9 : 0)
            if (!g.grounded && phNow === 'playing') {
                legL.rotation.x = 0.5
                legR.rotation.x = -0.35
                armL.rotation.x = -2.4
                armR.rotation.x = -2.1
            }
            if (phNow !== 'over') {
                hope.position.y += Math.abs(Math.sin(g.runPhase)) * 0.07
            }

            /* particles */
            if (phNow !== 'paused') {
                for (let i = 0; i < PMAX; i++) {
                    if (pLife[i] <= 0) continue
                    pLife[i] -= dtF
                    pVel[i * 3 + 1] -= 6 * dt
                    pPos[i * 3] += pVel[i * 3] * dt
                    pPos[i * 3 + 1] += pVel[i * 3 + 1] * dt
                    pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt
                    if (pLife[i] <= 0) pPos[i * 3 + 1] = -50
                }
                pGeo.attributes.position.needsUpdate = true
                pGeo.attributes.color.needsUpdate = true
            }

            /* camera */
            const shakeX = g.shake > 0.01 && !reduced ? rand(-g.shake, g.shake) * 0.3 : 0
            const shakeY = g.shake > 0.01 && !reduced ? rand(-g.shake, g.shake) * 0.2 : 0
            if (g.shake > 0.01) g.shake *= Math.pow(0.88, dtF); else g.shake = 0
            camera.position.set(g.x * 0.45 + shakeX, 3.6 + g.y * 0.25 + shakeY, 8.2)
            camera.lookAt(g.x * 0.72, 1.25, -12)

            renderer.render(scene, camera)
            rafRef.current = requestAnimationFrame(loop)
        }
        rafRef.current = requestAnimationFrame(loop)

        return () => {
            cancelAnimationFrame(rafRef.current)
            ro.disconnect()
            scene.traverse((obj) => {
                if (obj.geometry) obj.geometry.dispose()
                if (obj.material) {
                    const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
                    for (const m of mats) {
                        if (m.map) m.map.dispose()
                        m.dispose()
                    }
                }
            })
            renderer.dispose()
            threeRef.current = null
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    useEffect(() => {
        const onKey = (e) => {
            const code = e.code
            const inFrame = frameRef.current?.contains(document.activeElement)
            const playing = phaseRef.current === 'playing'
            if (playing) {
                if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'ArrowUp' || code === 'ArrowDown') e.preventDefault()
                if (code === 'ArrowLeft' || code === 'KeyA') doSwitch(-1)
                else if (code === 'ArrowRight' || code === 'KeyD') doSwitch(1)
                else if (code === 'ArrowUp' || code === 'KeyW' || code === 'Space') { e.preventDefault(); doJump() }
                else if (code === 'ArrowDown' || code === 'KeyS') doSlide()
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
    }, [doJump, doSlide, doSwitch, startGame, togglePause, setPhaseBoth])

    const onFramePointerDown = (e) => {
        if (e.target.closest('button')) return
        if (phaseRef.current === 'idle') { startGame(); return }
        if (phaseRef.current !== 'playing') return
        touchRef.current = { x: e.clientX, y: e.clientY }
    }
    const onFramePointerUp = (e) => {
        if (e.target.closest('button')) return
        if (phaseRef.current === 'idle') { startGame(); return }
        if (phaseRef.current !== 'playing') return
        const start = touchRef.current
        touchRef.current = null
        if (!start) { doJump(); return }
        const dx = e.clientX - start.x
        const dy = e.clientY - start.y
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) {
            doJump()
        } else if (Math.abs(dx) > Math.abs(dy)) {
            doSwitch(dx > 0 ? 1 : -1)
        } else if (dy < 0) {
            doJump()
        } else {
            doSlide()
        }
    }
    /* Click fallback (pointerup may not fire in some webviews) */
    const onFrameClick = (e) => {
        if (e.target.closest('button')) return
        if (phaseRef.current === 'idle') { startGame(); return }
        if (phaseRef.current !== 'playing') return
        /* a real pointerup already handled this gesture via touchRef reset */
        if (touchRef.current === null) doJump()
    }

    const toggleSound = () => {
        const next = !soundOn
        setSoundOn(next)
        soundRef.current = next
    }

    const mainLabel = phase === 'idle' ? 'Start dashing' : phase === 'playing' ? 'Pause' : phase === 'paused' ? 'Resume' : 'Play again'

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
                aria-label="Hope Dash 3D game. Left and right arrows switch lanes, up arrow or Space jumps, down arrow slides. Swipe on touch."
                onPointerDown={onFramePointerDown}
                onPointerUp={onFramePointerUp}
                onClick={onFrameClick}
            >
                <canvas ref={canvasRef} className="game-canvas" aria-hidden="true" />
                {phase === 'idle' && (
                    <div className="game-overlay">
                        <p className="game-overlay-eyebrow">← → lanes · ↑ jump · ↓ slide</p>
                        <h3 className="game-overlay-title">Ready to dash?</h3>
                        <p className="game-overlay-text">Hope’s off down the skyline road. Grab the pages, dodge the crates, duck the signs.</p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                            Start dashing →
                        </button>
                    </div>
                )}
                {phase === 'paused' && (
                    <div className="game-overlay">
                        <h3 className="game-overlay-title">Paused</h3>
                        <p className="game-overlay-text">Hope is holding a very heroic pose.</p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={togglePause}>
                            Resume →
                        </button>
                    </div>
                )}
                {phase === 'over' && (
                    <div className="game-overlay">
                        <p className="game-overlay-eyebrow">{isNewBest ? '★ New best score!' : 'Hope tripped spectacularly'}</p>
                        <h3 className="game-overlay-title">Wipeout</h3>
                        <p className="game-overlay-text">Score <strong>{score}</strong> · Best <strong>{best}</strong> · Pages <strong>{pages}</strong></p>
                        <button type="button" className="btn primary" onPointerDown={(e) => e.stopPropagation()} onClick={startGame}>
                            Dash again →
                        </button>
                    </div>
                )}
            </div>

            <p className="game-hint">
                <span><kbd>←</kbd><kbd>→</kbd> — switch lane</span>
                <span><kbd>↑</kbd> / <kbd>Space</kbd> — jump</span>
                <span><kbd>↓</kbd> — slide</span>
                <span>Swipe / tap on mobile · <kbd>P</kbd> pause</span>
            </p>
        </div>
    )
}
