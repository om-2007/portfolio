/* Shared tiny synth SFX for the arcade games. */

export function makeTone(audioRef, enabledRef) {
    return (f1, f2, dur, type = 'square', vol = 0.035, delay = 0) => {
        if (!enabledRef.current) return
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
        } catch { /* audio unavailable — games continue silently */ }
    }
}

export const rand = (min, max) => min + Math.random() * (max - min)
export const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

export function readBest(key) {
    try { return Number(localStorage.getItem(key)) || 0 } catch { return 0 }
}

export function writeBest(key, value) {
    try { localStorage.setItem(key, String(value)) } catch { /* ignore */ }
}
