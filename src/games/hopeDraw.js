/* Canvas portraits of Hope (suited, page-headed) shared by the arcade games.
   Coordinates: figures are drawn around (x, feetY) — feet at y, body above. */

export const INK = '#17150f'
export const INK_SOFT = '#221f19'
export const PAPER = '#f6f1e7'
export const PAPER_CARD = '#fffdf7'
export const PAPER_2 = '#efe7d6'
export const LINE = '#ddd3bf'
export const ACCENT = '#e4572e'
export const ACCENT_DARK = '#bc3f12'
export const GOLD = '#e9a13b'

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

function face(ctx, cx, cy, s, expression = 'happy') {
    ctx.strokeStyle = PAPER
    ctx.lineCap = 'round'
    /* brows */
    ctx.lineWidth = 1.8 * s
    ctx.beginPath()
    ctx.moveTo(cx - 9 * s, cy - 5 * s)
    ctx.lineTo(cx - 3 * s, cy - 6 * s)
    ctx.moveTo(cx + 3 * s, cy - 6 * s)
    ctx.lineTo(cx + 9 * s, cy - 5 * s)
    ctx.stroke()
    /* eyes */
    ctx.lineWidth = 2 * s
    ctx.beginPath()
    const eyeY = expression === 'sleepy' ? cy - 1 * s : cy
    ctx.arc(cx - 6 * s, eyeY, 3.1 * s, Math.PI, 0)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx + 6 * s, eyeY, 3.1 * s, Math.PI, 0)
    ctx.stroke()
    /* mouth */
    ctx.beginPath()
    if (expression === 'excited') {
        ctx.ellipse(cx, cy + 5 * s, 3 * s, 3.6 * s, 0, 0, Math.PI * 2)
        ctx.fillStyle = PAPER
        ctx.fill()
    } else {
        ctx.arc(cx, cy + 3 * s, 3.4 * s, Math.PI * 0.15, Math.PI * 0.85)
        ctx.stroke()
    }
    /* blush */
    ctx.fillStyle = 'rgba(228,87,46,0.55)'
    ctx.beginPath()
    ctx.ellipse(cx - 9 * s, cy + 2 * s, 2.4 * s, 1.5 * s, 0, 0, Math.PI * 2)
    ctx.ellipse(cx + 9 * s, cy + 2 * s, 2.4 * s, 1.5 * s, 0, 0, Math.PI * 2)
    ctx.fill()
}

function headBase(ctx, x, y, w, h, golden = false) {
    rr(ctx, x, y, w, h, w * 0.26)
    ctx.fillStyle = golden ? '#f7e3b0' : PAPER_CARD
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = INK
    ctx.stroke()
    /* hair swoosh */
    ctx.save()
    rr(ctx, x, y, w, h, w * 0.26)
    ctx.clip()
    ctx.fillStyle = golden ? ACCENT_DARK : INK
    ctx.beginPath()
    ctx.moveTo(x, y + h * 0.36)
    ctx.quadraticCurveTo(x + w / 2, y - h * 0.12, x + w, y + h * 0.36)
    ctx.lineTo(x + w, y)
    ctx.quadraticCurveTo(x + w / 2, y - h * 0.22, x, y)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
    /* face screen */
    const fw = w * 0.72
    const fh = h * 0.6
    rr(ctx, x + (w - fw) / 2, y + h * 0.22, fw, fh, fh * 0.3)
    ctx.fillStyle = INK
    ctx.fill()
    return { fw, fh }
}

/* Full suited figure, feet at feetY, roughly 78 units tall at scale 1. */
export function drawHopeFigure(ctx, x, feetY, { scale = 1, tilt = 0, wingPhase = 0, flying = false, legPhase = 0 } = {}) {
    ctx.save()
    ctx.translate(x, feetY)
    ctx.rotate(tilt)
    ctx.scale(scale, scale)
    ctx.lineCap = 'round'

    const swing = flying ? 0 : Math.sin(legPhase)
    const liftA = flying ? 3 : Math.max(0, Math.cos(legPhase)) * 4
    const liftB = flying ? 6 : Math.max(0, Math.cos(legPhase + Math.PI)) * 4

    /* legs */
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

    /* arms / wings */
    ctx.lineWidth = 5
    const flap = flying ? Math.sin(wingPhase) * 8 : 0
    ctx.beginPath()
    ctx.moveTo(-13, -30)
    ctx.lineTo(-18 - swing * 6, -20 - flap + liftA * 0.5)
    ctx.lineTo(-13 - swing * 6, -13 - flap * 0.4)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(13, -30)
    ctx.lineTo(18 + swing * 6, -20 - flap + liftB * 0.5)
    ctx.lineTo(13 + swing * 6, -10 - flap * 0.4)
    ctx.stroke()

    /* suit */
    rr(ctx, -14, -38, 28, 26, 6)
    ctx.fillStyle = INK_SOFT
    ctx.fill()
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
    headBase(ctx, -17, -64, 34, 28)
    face(ctx, 0, -44, 1, 'happy')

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

/* Head-only portrait centered at (x, y); size = head width in px.
   pop scales the bounce (0 = hidden in hole, 1 = fully up). */
export function drawHopeHead(ctx, x, y, { size = 74, pop = 1, golden = false, expression = 'happy', squash = 0 } = {}) {
    ctx.save()
    ctx.translate(x, y)
    const sy = (1 - squash * 0.35) * pop
    ctx.scale(1, Math.max(sy, 0.001))
    ctx.translate(-x, -y)

    const w = size
    const h = size * 0.82
    const hx = x - w / 2
    const hy = y - h / 2
    headBase(ctx, hx, hy, w, h, golden)
    if (golden) {
        /* little crown */
        ctx.fillStyle = GOLD
        ctx.strokeStyle = INK
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(hx + w * 0.18, hy + 2)
        ctx.lineTo(hx + w * 0.3, hy - 12)
        ctx.lineTo(hx + w * 0.5, hy - 2)
        ctx.lineTo(hx + w * 0.7, hy - 12)
        ctx.lineTo(hx + w * 0.82, hy + 2)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
    }
    face(ctx, x, y + h * 0.08, w / 34, expression)

    ctx.restore()
}
