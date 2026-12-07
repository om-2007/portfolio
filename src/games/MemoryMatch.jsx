import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import { makeTone, readBest, writeBest } from './sound'
import FullscreenButton from './FullscreenButton'

/* Memory Match — flip cards, match Om's projects & stack. */

const BEST_KEY = 'memory-match-best'

const PAIRS = [
    { label: 'Blue', shape: '●', color: '#bc3f12' },
    { label: 'Imergene', shape: '◆', color: '#17150f' },
    { label: 'Python', shape: '▲', color: '#bc3f12' },
    { label: 'React', shape: '✳', color: '#17150f' },
    { label: 'PyTorch', shape: '■', color: '#bc3f12' },
    { label: 'Next.js', shape: '✚', color: '#17150f' },
    { label: 'TypeScript', shape: '★', color: '#bc3f12' },
    { label: 'Git', shape: '♥', color: '#17150f' },
]

function shuffledDeck() {
    const deck = PAIRS.flatMap((p, i) => [
        { uid: `${i}-a`, pair: i },
        { uid: `${i}-b`, pair: i },
    ])
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[deck[i], deck[j]] = [deck[j], deck[i]]
    }
    return deck
}

export default function MemoryMatch() {
    const audioRef = useRef(null)
    const soundRef = useRef(true)
    const timerRef = useRef(null)
    const startedRef = useRef(false)

    const [phase, setPhase] = useState('idle')
    const [deck, setDeck] = useState(() => shuffledDeck())
    const [flipped, setFlipped] = useState([])
    const [matched, setMatched] = useState(() => new Set())
    const [moves, setMoves] = useState(0)
    const [seconds, setSeconds] = useState(0)
    const [soundOn, setSoundOn] = useState(true)
    const [isNewBest, setIsNewBest] = useState(false)
    const [best, setBest] = useState(() => readBest(BEST_KEY))

    const tone = useCallback(makeTone(audioRef, soundRef), [])
    const sfxFlip = useCallback(() => tone(520, 620, 0.06, 'sine', 0.035), [tone])
    const sfxMatch = useCallback(() => { tone(880, 880, 0.08, 'sine', 0.045); tone(1174, 1174, 0.11, 'sine', 0.04, 0.07) }, [tone])
    const sfxMiss = useCallback(() => tone(300, 220, 0.12, 'triangle', 0.03), [tone])
    const sfxWin = useCallback(() => { tone(659, 659, 0.1, 'square', 0.035); tone(880, 880, 0.1, 'square', 0.035, 0.1); tone(1174, 1174, 0.16, 'square', 0.035, 0.2); tone(1568, 1568, 0.22, 'square', 0.03, 0.3) }, [tone])

    const score = useMemo(() => Math.max(0, matched.size * 50 - moves * 5), [matched, moves])

    const startGame = useCallback(() => {
        setDeck(shuffledDeck())
        setFlipped([])
        setMatched(new Set())
        setMoves(0)
        setSeconds(0)
        startedRef.current = false
        setIsNewBest(false)
        setPhase('playing')
    }, [])

    /* clock */
    useEffect(() => {
        if (phase !== 'playing') return
        timerRef.current = setInterval(() => setSeconds((s) => s + 1), 1000)
        return () => clearInterval(timerRef.current)
    }, [phase])

    const handleCard = (index) => {
        if (phase !== 'playing') return
        if (flipped.length >= 2 || flipped.includes(index) || matched.has(deck[index].pair)) return
        if (!startedRef.current) startedRef.current = true
        sfxFlip()
        const next = [...flipped, index]
        setFlipped(next)
        if (next.length === 2) {
            const [a, b] = next
            if (deck[a].pair === deck[b].pair) {
                sfxMatch()
                setMatched((prev) => {
                    const set = new Set(prev)
                    set.add(deck[a].pair)
                    if (set.size === PAIRS.length) {
                        const finalScore = Math.max(0, set.size * 50 - moves * 5)
                        setTimeout(() => {
                            sfxWin()
                            setBest((prevBest) => {
                                if (finalScore > prevBest) {
                                    setIsNewBest(true)
                                    writeBest(BEST_KEY, finalScore)
                                    return finalScore
                                }
                                return prevBest
                            })
                            setPhase('over')
                        }, 650)
                    }
                    return set
                })
                setFlipped([])
            } else {
                setMoves((m) => m + 1)
                sfxMiss()
                setTimeout(() => setFlipped((prev) => prev.filter((i) => i !== a && i !== b)), 750)
            }
        }
    }

    const toggleSound = () => {
        const next = !soundOn
        setSoundOn(next)
        soundRef.current = next
    }

    const timeText = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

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
                    <span className="game-hud-label">Moves</span>
                    <span className="game-hud-value">{moves}</span>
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
                    <button type="button" className="btn primary" onClick={startGame}>
                        {phase === 'idle' ? 'Start matching' : 'Restart'}
                    </button>
                </div>
            </div>

            <div className="mem-wrap">
                <div className="mem-grid" role="grid" aria-label="Memory matching cards">
                    {deck.map((card, i) => {
                        const pair = PAIRS[card.pair]
                        const isMatched = matched.has(card.pair)
                        const isFlipped = isMatched || flipped.includes(i)
                        return (
                            <button
                                key={card.uid}
                                type="button"
                                className={`memo-card${isFlipped ? ' flipped' : ''}${isMatched ? ' matched' : ''}`}
                                onClick={() => handleCard(i)}
                                disabled={isFlipped || phase !== 'playing'}
                                aria-label={isFlipped ? pair.label : 'Face-down card'}
                                aria-pressed={isFlipped}
                            >
                                <span className="memo-inner">
                                    <span className="memo-face memo-back">
                                        <span className="memo-back-mark">?</span>
                                    </span>
                                    <span className="memo-face memo-front">
                                        <span className="memo-shape" style={{ color: pair.color }}>{pair.shape}</span>
                                        <span className="memo-label">{pair.label}</span>
                                    </span>
                                </span>
                            </button>
                        )
                    })}
                </div>

                {phase === 'idle' && (
                    <div className="game-overlay memo-overlay">
                        <p className="game-overlay-eyebrow">Flip two cards · find the pair</p>
                        <h3 className="game-overlay-title">Good memory?</h3>
                        <p className="game-overlay-text">Match all 8 pairs — projects &amp; stack. Fewer wasted moves, bigger score.</p>
                        <button type="button" className="btn primary" onClick={startGame}>
                            Start matching →
                        </button>
                    </div>
                )}
                {phase === 'over' && (
                    <div className="game-overlay memo-overlay">
                        <p className="game-overlay-eyebrow">{isNewBest ? '★ New best score!' : 'Sharp mind detected'}</p>
                        <h3 className="game-overlay-title">All matched!</h3>
                        <p className="game-overlay-text">
                            Score <strong>{score}</strong> · Best <strong>{best}</strong> · Moves <strong>{moves}</strong> · Time <strong>{timeText}</strong>
                        </p>
                        <button type="button" className="btn primary" onClick={startGame}>
                            Play again →
                        </button>
                    </div>
                )}
            </div>

            <p className="game-hint">
                <span>Click / tap / Tab + Enter — flip a card</span>
                <span>Match +50 · Miss −5</span>
                <span>8 pairs hide below</span>
            </p>
        </div>
    )
}
