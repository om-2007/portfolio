import { useState } from 'react'
import HopeGame from '../components/HopeGame'
import FlappyHope from './FlappyHope'
import PaperSnake from './PaperSnake'
import WhackHope from './WhackHope'
import BrickBreaker from './BrickBreaker'
import MemoryMatch from './MemoryMatch'
import ArcheryRange from './ArcheryRange'
import HopeBlaster from './HopeBlaster'
import HopeRacer from './HopeRacer'
import HopeDash3D from './HopeDash3D'
import { GAMES, COMING_SOON } from './gamesData'
import { readBest } from './sound'

const INK = '#17150f'
const PAPER = '#f6f1e7'
const PAPER_2 = '#efe7d6'
const PAPER_CARD = '#fffdf7'
const LINE = '#ddd3bf'
const ACCENT = '#e4572e'
const ACCENT_DARK = '#bc3f12'
const SKYLINE = '#e7dcc0'

function MiniHope({ x, y, s = 1 }) {
    return (
        <g transform={`translate(${x},${y}) scale(${s})`}>
            <line x1="0" y1="-34" x2="0" y2="-40" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="0" cy="-42" r="3.4" fill={ACCENT} stroke={INK} strokeWidth="1.2" />
            <rect x="-17" y="-34" width="34" height="28" rx="9" fill={PAPER_CARD} stroke={INK} strokeWidth="2" />
            <path d="M-17 -24 Q0 -38 17 -24 L17 -34 Q0 -40 -17 -34 Z" fill={INK} />
            <rect x="-12" y="-28" width="24" height="17" rx="5" fill={INK} />
            <path d="M-9 -22 L-3 -23 M3 -23 L9 -22" stroke={PAPER} strokeWidth="1.8" strokeLinecap="round" />
            <path d="M-9 -19 Q-6 -22 -3 -19 M3 -19 Q6 -22 9 -19" stroke={PAPER} strokeWidth="2" fill="none" strokeLinecap="round" />
            <path d="M-3.5 -14 Q0 -11.5 3.5 -14" stroke={PAPER} strokeWidth="2" fill="none" strokeLinecap="round" />
            <rect x="-13" y="-6" width="26" height="24" rx="5" fill="#221f19" />
            <polygon points="-5,-6 5,-6 0,4" fill={PAPER_CARD} />
            <polygon points="-2,-5 2,-5 3,4 0,7 -3,4" fill={ACCENT} />
            <line x1="-5" y1="18" x2="-8" y2="27" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <line x1="5" y1="18" x2="8" y2="27" stroke={INK} strokeWidth="5" strokeLinecap="round" />
        </g>
    )
}

function Preview({ kind }) {
    if (kind === 'runner') {
        return (
            <svg viewBox="0 0 320 180" className="hub-preview-svg" role="img" aria-label="Hope Runner preview">
                <rect width="320" height="180" fill="#f7efdb" />
                <circle cx="272" cy="38" r="17" fill={ACCENT} stroke={INK} strokeWidth="2" />
                <rect x="150" y="86" width="34" height="54" fill={SKYLINE} />
                <rect x="192" y="66" width="42" height="74" fill={SKYLINE} />
                <rect x="242" y="96" width="30" height="44" fill={SKYLINE} />
                <rect x="0" y="140" width="320" height="40" fill={PAPER_2} />
                <line x1="0" y1="140" x2="320" y2="140" stroke={INK} strokeWidth="3" />
                <rect x="212" y="104" width="32" height="36" rx="4" fill="#221f19" stroke={INK} strokeWidth="2" />
                <polygon points="212,126 244,116 244,124 212,134" fill={ACCENT} />
                <rect x="120" y="84" width="15" height="20" rx="2" fill={PAPER_CARD} stroke={INK} strokeWidth="1.6" transform="rotate(14 127 94)" />
                <polygon points="129,84 135,90 129,90" fill={ACCENT} transform="rotate(14 127 94)" />
                <MiniHope x={64} y={128} s={0.72} />
                <line x1="24" y1="118" x2="40" y2="118" stroke={INK} strokeWidth="2.5" strokeLinecap="round" opacity="0.35" />
                <line x1="18" y1="108" x2="30" y2="108" stroke={INK} strokeWidth="2.5" strokeLinecap="round" opacity="0.35" />
            </svg>
        )
    }
    if (kind === 'flappy') {
        return (
            <svg viewBox="0 0 320 180" className="hub-preview-svg" role="img" aria-label="Flappy Hope preview">
                <rect width="320" height="180" fill="#f7efdb" />
                <rect x="58" y="0" width="52" height="62" fill="#221f19" stroke={INK} strokeWidth="2" />
                <rect x="55" y="62" width="58" height="13" fill={ACCENT} stroke={INK} strokeWidth="2" />
                <rect x="58" y="118" width="52" height="62" fill="#221f19" stroke={INK} strokeWidth="2" />
                <rect x="55" y="105" width="58" height="13" fill={ACCENT} stroke={INK} strokeWidth="2" />
                <rect x="218" y="0" width="52" height="34" fill="#221f19" stroke={INK} strokeWidth="2" />
                <rect x="215" y="34" width="58" height="13" fill={ACCENT} stroke={INK} strokeWidth="2" />
                <rect x="218" y="92" width="52" height="88" fill="#221f19" stroke={INK} strokeWidth="2" />
                <rect x="215" y="79" width="58" height="13" fill={ACCENT} stroke={INK} strokeWidth="2" />
                <rect x="0" y="164" width="320" height="16" fill={PAPER_2} />
                <line x1="0" y1="164" x2="320" y2="164" stroke={INK} strokeWidth="3" />
                <g transform="translate(158,92) rotate(-10)">
                    <path d="M-16 -2 L-26 -12 M-16 2 L-27 6" stroke={INK} strokeWidth="4" strokeLinecap="round" />
                    <path d="M16 -2 L26 -12 M16 2 L27 6" stroke={INK} strokeWidth="4" strokeLinecap="round" />
                    <rect x="-15" y="-12" width="30" height="24" rx="6" fill="#221f19" />
                    <polygon points="-5,-12 5,-12 0,-3" fill={PAPER_CARD} />
                    <polygon points="-2,-10 2,-10 2.5,-1 0,2 -2.5,-1" fill={ACCENT} />
                    <rect x="-19" y="-38" width="38" height="28" rx="10" fill={PAPER_CARD} stroke={INK} strokeWidth="2" />
                    <path d="M-19 -28 Q0 -44 19 -28 L19 -38 Q0 -44 -19 -38 Z" fill={INK} />
                    <rect x="-13" y="-32" width="26" height="18" rx="5" fill={INK} />
                    <path d="M-9 -25 Q-6 -28 -3 -25 M3 -25 Q6 -28 9 -25" stroke={PAPER} strokeWidth="2" fill="none" strokeLinecap="round" />
                    <path d="M-3.5 -18 Q0 -15.5 3.5 -18" stroke={PAPER} strokeWidth="2" fill="none" strokeLinecap="round" />
                    <line x1="0" y1="-38" x2="0" y2="-44" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
                    <circle cx="0" cy="-46" r="3.2" fill={ACCENT} stroke={INK} strokeWidth="1.2" />
                </g>
            </svg>
        )
    }
    if (kind === 'snake') {
        return (
            <svg viewBox="0 0 320 180" className="hub-preview-svg" role="img" aria-label="Paper Snake preview">
                <rect width="320" height="180" fill="#f7efdb" />
                <rect x="18" y="18" width="284" height="144" rx="12" fill={PAPER_CARD} stroke={INK} strokeWidth="3" />
                {Array.from({ length: 7 }, (_, i) => Array.from({ length: 3 }, (_, j) => (
                    <circle key={`${i}-${j}`} cx={58 + i * 36} cy={52 + j * 36} r="2" fill={LINE} />
                )))}
                <rect x="52" y="110" width="30" height="30" rx="9" fill="#221f19" />
                <rect x="84" y="110" width="30" height="30" rx="9" fill="#33302a" />
                <rect x="116" y="110" width="30" height="30" rx="9" fill="#221f19" />
                <rect x="148" y="110" width="30" height="30" rx="9" fill={PAPER_CARD} stroke={INK} strokeWidth="2.2" />
                <rect x="156" y="118" width="14" height="14" rx="4" fill={INK} />
                <circle cx="166" cy="123" r="2" fill={PAPER} />
                <circle cx="166" cy="129" r="2" fill={PAPER} />
                <line x1="178" y1="125" x2="186" y2="125" stroke={ACCENT} strokeWidth="2.4" strokeLinecap="round" />
                <g transform="translate(252,66) rotate(12)">
                    <rect x="-11" y="-15" width="22" height="30" rx="3" fill={PAPER_CARD} stroke={INK} strokeWidth="2" />
                    <polygon points="4,-15 11,-8 4,-8" fill={ACCENT} />
                    <line x1="-6" y1="-2" x2="6" y2="-2" stroke={INK} strokeWidth="2" opacity="0.55" strokeLinecap="round" />
                    <line x1="-6" y1="3" x2="6" y2="3" stroke={INK} strokeWidth="2" opacity="0.55" strokeLinecap="round" />
                    <line x1="-6" y1="8" x2="1" y2="8" stroke={INK} strokeWidth="2" opacity="0.55" strokeLinecap="round" />
                </g>
                <path d="M228 56 l4 8 8 1 -6 6 1 8 -7 -4 -7 4 1 -8 -6 -6 8 -1 Z" fill={ACCENT} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
        )
    }
    if (kind === 'whack') {
        return (
            <svg viewBox="0 0 320 180" className="hub-preview-svg" role="img" aria-label="Whack-a-Hope preview">
                <rect width="320" height="180" fill="#f7efdb" />
                <ellipse cx="160" cy="44" rx="86" ry="16" fill={PAPER_2} opacity="0.6" />
                {[70, 160, 250].map((x) => (
                    <g key={x}>
                        <ellipse cx={x} cy="138" rx="42" ry="13" fill="#221f19" />
                        <ellipse cx={x} cy="138" rx="42" ry="13" fill="none" stroke={INK} strokeWidth="2" />
                    </g>
                ))}
                <g transform="translate(160,96)">
                    <rect x="-34" y="-34" width="68" height="56" rx="18" fill={PAPER_CARD} stroke={INK} strokeWidth="3" />
                    <path d="M-34 -12 Q0 -44 34 -12 L34 -34 Q0 -48 -34 -34 Z" fill={INK} />
                    <rect x="-24" y="-26" width="48" height="34" rx="10" fill={INK} />
                    <path d="M-16 -14 L-6 -16 M6 -16 L16 -14" stroke={PAPER} strokeWidth="3" strokeLinecap="round" />
                    <path d="M-15 -10 Q-10 -14 -5 -10 M5 -10 Q10 -14 15 -10" stroke={PAPER} strokeWidth="3" fill="none" strokeLinecap="round" />
                    <path d="M-6 0 Q0 4 6 0" stroke={PAPER} strokeWidth="3" fill="none" strokeLinecap="round" />
                    <line x1="0" y1="-34" x2="0" y2="-42" stroke={INK} strokeWidth="3" strokeLinecap="round" />
                    <circle cx="0" cy="-45" r="4.5" fill={ACCENT} stroke={INK} strokeWidth="1.6" />
                </g>
                <path d="M118 52 l3.5 7 8 1 -6 5.5 1.5 8 -7 -4 -7 4 1.5 -8 -6 -5.5 8 -1 Z" fill={ACCENT} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
                <path d="M206 58 l3 6 7 1 -5 4.5 1.2 7 -6 -3.5 -6 3.5 1.2 -7 -5 -4.5 7 -1 Z" fill={ACCENT} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
        )
    }
    if (kind === 'archery') {
        return (
            <svg viewBox="0 0 320 180" className="hub-preview-svg" role="img" aria-label="Bullseye Hope archery preview">
                <rect width="320" height="180" fill="#f7efdb" />
                <circle cx="252" cy="72" r="34" fill={PAPER_CARD} stroke={INK} strokeWidth="2.4" />
                <circle cx="252" cy="72" r="22" fill={ACCENT} stroke={INK} strokeWidth="1.8" />
                <circle cx="252" cy="72" r="11" fill={PAPER_CARD} stroke={INK} strokeWidth="1.6" />
                <circle cx="252" cy="72" r="4.5" fill={ACCENT_DARK} />
                <path d="M186 60 l3 6 6 1 -4.5 4 1 6.5 -5.5 -3 -5.5 3 1 -6.5 -4.5 -4 6 -1 Z" fill={ACCENT} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
                <rect x="0" y="150" width="320" height="30" fill={PAPER_2} />
                <line x1="0" y1="150" x2="320" y2="150" stroke={INK} strokeWidth="3" />
                <MiniHope x={70} y={118} s={0.66} />
                <path d="M96 92 Q128 112 96 138" fill="none" stroke="#8a6a3b" strokeWidth="4" strokeLinecap="round" />
                <line x1="96" y1="92" x2="82" y2="115" stroke={INK} strokeWidth="1.6" />
                <line x1="96" y1="138" x2="82" y2="115" stroke={INK} strokeWidth="1.6" />
                <line x1="82" y1="115" x2="252" y2="72" stroke={INK} strokeWidth="3" strokeLinecap="round" />
                <polygon points="252,72 240,66 242,78" fill={ACCENT} />
            </svg>
        )
    }
    if (kind === 'blaster') {
        return (
            <svg viewBox="0 0 320 180" className="hub-preview-svg" role="img" aria-label="Hope Blaster preview">
                <rect width="320" height="180" fill="#f7efdb" />
                <rect x="16" y="16" width="288" height="148" rx="14" fill={PAPER_CARD} stroke={INK} strokeWidth="3" />
                {[[70, 60], [140, 130], [252, 56], [262, 132]].map(([cx, cy]) => (
                    <g key={`${cx}-${cy}`}>
                        <circle cx={cx} cy={cy} r="17" fill="#221f19" stroke={INK} strokeWidth="2" />
                        <circle cx={cx - 6} cy={cy - 2} r="3.4" fill={PAPER} />
                        <circle cx={cx + 6} cy={cy - 2} r="3.4" fill={PAPER} />
                        <path d={`M${cx - 8} ${cy - 8} L${cx - 2} ${cy - 5} M${cx + 8} ${cy - 8} L${cx + 2} ${cy - 5}`} stroke={PAPER} strokeWidth="2.2" strokeLinecap="round" />
                    </g>
                ))}
                <MiniHope x={168} y={104} s={0.62} />
                <rect x="176" y="78" width="30" height="9" rx="4" fill={INK} transform="rotate(-24 176 82)" />
                <circle cx="216" cy="64" r="4" fill={ACCENT} stroke={INK} strokeWidth="1.4" />
                <circle cx="234" cy="54" r="3.4" fill={ACCENT} stroke={INK} strokeWidth="1.2" />
                <path d="M122 96 l3 6 6 1 -4.5 4 1 6.5 -5.5 -3 -5.5 3 1 -6.5 -4.5 -4 6 -1 Z" fill={ACCENT} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
        )
    }
    if (kind === 'racer') {
        return (
            <svg viewBox="0 0 320 180" className="hub-preview-svg" role="img" aria-label="Hope Racer preview">
                <rect width="320" height="180" fill="#f7efdb" />
                <rect x="102" y="0" width="116" height="180" fill="#26231d" />
                <line x1="102" y1="0" x2="102" y2="180" stroke={ACCENT} strokeWidth="4" />
                <line x1="218" y1="0" x2="218" y2="180" stroke={ACCENT} strokeWidth="4" />
                {[140, 179].map((x) => (
                    <g key={x}>
                        <rect x={x - 3} y="14" width="6" height="26" fill={PAPER} />
                        <rect x={x - 3} y="66" width="6" height="26" fill={PAPER} />
                        <rect x={x - 3} y="118" width="6" height="26" fill={PAPER} />
                    </g>
                ))}
                <circle cx="46" cy="52" r="11" fill="#221f19" />
                <circle cx="274" cy="96" r="13" fill="#221f19" />
                <circle cx="50" cy="132" r="9" fill="#221f19" />
                <g transform="translate(160,128)">
                    <rect x="-24" y="-38" width="48" height="76" rx="12" fill={INK} stroke={INK} strokeWidth="2" />
                    <rect x="-4" y="-34" width="8" height="68" fill={ACCENT} />
                    <rect x="-16" y="-18" width="32" height="24" rx="5" fill="#d9e2e2" stroke={INK} strokeWidth="1.6" />
                    <circle cx="0" cy="-6" r="10" fill={PAPER_CARD} stroke={INK} strokeWidth="1.8" />
                    <rect x="-6" y="-12" width="12" height="9" rx="3" fill={INK} />
                    <circle cx="-16" cy="-34" r="4" fill="#ffd166" />
                    <circle cx="16" cy="-34" r="4" fill="#ffd166" />
                </g>
                <g transform="translate(141,44) rotate(10)">
                    <rect x="-24" y="-34" width="48" height="68" rx="11" fill={ACCENT_DARK} stroke={INK} strokeWidth="2" />
                    <rect x="-15" y="-14" width="30" height="22" rx="5" fill="#d9e2e2" stroke={INK} strokeWidth="1.6" />
                    <circle cx="-15" cy="30" r="3.6" fill={ACCENT} />
                    <circle cx="15" cy="30" r="3.6" fill={ACCENT} />
                </g>
                <g transform="translate(255,36) rotate(-10)">
                    <rect x="-9" y="-12" width="17" height="23" rx="2" fill={PAPER_CARD} stroke={INK} strokeWidth="1.6" />
                    <polygon points="3,-12 8,-6 3,-6" fill={ACCENT} />
                </g>
            </svg>
        )
    }
    if (kind === 'dash3d') {
        return (
            <svg viewBox="0 0 320 180" className="hub-preview-svg" role="img" aria-label="Hope Dash 3D preview">
                <rect width="320" height="180" fill="#f7efdb" />
                <circle cx="274" cy="36" r="16" fill={ACCENT} stroke={INK} strokeWidth="2" />
                <rect x="0" y="138" width="320" height="42" fill={PAPER_2} />
                <rect x="8" y="96" width="26" height="44" fill={SKYLINE} />
                <rect x="40" y="110" width="20" height="30" fill={SKYLINE} />
                <rect x="262" y="102" width="24" height="38" fill={SKYLINE} />
                <rect x="292" y="86" width="20" height="54" fill={SKYLINE} />
                <polygon points="126,180 149,72 171,72 194,180" fill="#26231d" />
                <polygon points="157,168 163,168 161,150 159,150" fill={PAPER} />
                <polygon points="158,134 162,134 161,122 159,122" fill={PAPER} />
                <polygon points="166,168 172,168 168,150 164,150" fill={PAPER} />
                <polygon points="166,134 169,134 167,122 165,122" fill={PAPER} />
                <rect x="108" y="104" width="20" height="16" rx="2" fill="#221f19" stroke={INK} strokeWidth="1.6" />
                <rect x="108" y="111" width="20" height="4" fill={ACCENT} />
                <rect x="192" y="86" width="34" height="8" rx="2" fill={PAPER_CARD} stroke={INK} strokeWidth="1.6" />
                <rect x="192" y="89" width="34" height="3" fill={ACCENT} />
                <line x1="196" y1="94" x2="196" y2="106" stroke={INK} strokeWidth="3" />
                <line x1="222" y1="94" x2="222" y2="106" stroke={INK} strokeWidth="3" />
                <g transform="translate(238,112) rotate(12)">
                    <rect x="-7" y="-10" width="14" height="19" rx="2" fill={PAPER_CARD} stroke={INK} strokeWidth="1.5" />
                    <polygon points="3,-10 7,-6 3,-6" fill={ACCENT} />
                </g>
                <MiniHope x={160} y={140} s={0.6} />
            </svg>
        )
    }
    if (kind === 'breakout') {
        return (
            <svg viewBox="0 0 320 180" className="hub-preview-svg" role="img" aria-label="Brick Breaker preview">
                <rect width="320" height="180" fill="#f7efdb" />
                {[0, 1, 2].map((r) => [0, 1, 2, 3, 4].map((c) => (
                    <rect key={`${r}-${c}`} x={36 + c * 52} y={22 + r * 24} width="44" height="16" rx="3" fill={r === 1 ? ACCENT : '#221f19'} stroke={INK} strokeWidth="1.6" />
                )))}
                <circle cx="196" cy="122" r="8" fill={PAPER_CARD} stroke={INK} strokeWidth="2" />
                <rect x="118" y="152" width="84" height="12" rx="6" fill={INK} />
                <rect x="118" y="152" width="84" height="6" rx="3" fill={ACCENT} />
            </svg>
        )
    }
    return (
        <svg viewBox="0 0 320 180" className="hub-preview-svg" role="img" aria-label="Memory Match preview">
            <rect width="320" height="180" fill="#f7efdb" />
            {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => {
                const flipped = (r === 1 && c === 1) || (r === 1 && c === 2)
                return (
                    <g key={`${r}-${c}`}>
                        <rect x={52 + c * 58} y={24 + r * 48} width="46" height="40" rx="6" fill={flipped ? PAPER_CARD : '#221f19'} stroke={INK} strokeWidth="2" />
                        {flipped
                            ? <circle cx={75 + c * 58} cy={44 + r * 48} r="9" fill={ACCENT} stroke={INK} strokeWidth="1.6" />
                            : <text x={75 + c * 58} y={51 + r * 48} textAnchor="middle" fontFamily="Georgia, serif" fontSize="19" fill={PAPER}>?</text>}
                    </g>
                )
            }))}
        </svg>
    )
}

const GENRES = ['All', 'Arcade', 'Shooting', 'Racing', 'Classic', 'Reaction', 'Puzzle']

export default function GamesHub() {
    const [filter, setFilter] = useState('All')
    const [bests] = useState(() => Object.fromEntries(GAMES.map((g) => [g.slug, readBest(g.bestKey)])))

    const shown = GAMES.filter((g) => filter === 'All' || g.genre === filter)

    return (
        <section className="hub-section">
            <div className="wrap">
                <a className="hub-back" href="#/">← Back to portfolio</a>
                <p className="eyebrow">The Arcade · By Om &amp; Hope</p>
                <h1 className="hub-title">Pick your <em>poison.</em></h1>
                <p className="hub-lead">
                    {GAMES.length} tiny games, built into this portfolio because scrolling is boring and Hope was bored.
                    Every best score is saved on your device — no accounts, no mercy.
                </p>

                <div className="hub-stats" aria-hidden="true">
                    <span><strong>{GAMES.length}</strong> games ready</span>
                    {COMING_SOON.length > 0 && <span><strong>{COMING_SOON.length}</strong> in the workshop</span>}
                    <span><strong>∞</strong> bragging rights</span>
                </div>

                <div className="hub-filters" role="group" aria-label="Filter games by genre">
                    {GENRES.map((genre) => (
                        <button
                            key={genre}
                            type="button"
                            className={`hub-chip${filter === genre ? ' active' : ''}`}
                            onClick={() => setFilter(genre)}
                            aria-pressed={filter === genre}
                        >
                            {genre}
                        </button>
                    ))}
                </div>

                <div className="hub-grid">
                    {shown.map((game) => (
                        <article key={game.slug} className="hub-card">
                            <div className="hub-preview">
                                <Preview kind={game.preview} />
                            </div>
                            <div className="hub-card-body">
                                <div className="hub-card-meta">
                                    <span className="hub-genre">{game.genre}</span>
                                    <span className="hub-best">{bests[game.slug] > 0 ? `Best ${bests[game.slug]}` : 'No score yet'}</span>
                                </div>
                                <h2 className="hub-card-title">{game.title}</h2>
                                <p className="hub-card-pitch">{game.pitch}</p>
                                <p className="hub-card-controls">{game.controls}</p>
                                <a className="text-link solid" href={`#/game/${game.slug}`}>
                                    Play now <span className="arr" aria-hidden="true">↗</span>
                                </a>
                            </div>
                        </article>
                    ))}

                    {COMING_SOON.map((game) => (
                        <article key={game.title} className="hub-card hub-card-soon" aria-label={`${game.title} coming soon`}>
                            <div className="hub-preview hub-preview-soon">
                                <Preview kind={game.preview} />
                            </div>
                            <div className="hub-card-body">
                                <div className="hub-card-meta">
                                    <span className="hub-genre">{game.genre}</span>
                                    <span className="hub-soon-pill">In the workshop</span>
                                </div>
                                <h2 className="hub-card-title">{game.title}</h2>
                                <p className="hub-card-pitch">{game.pitch}</p>
                                <p className="hub-card-controls">Coming soon — no promises, just vibes.</p>
                            </div>
                        </article>
                    ))}
                </div>

                <p className="hub-note">
                    Every game works with keyboard and touch. Best scores live in your browser (localStorage) — clear them and you’re back to being a nobody here.
                </p>
            </div>
        </section>
    )
}

const GAME_COMPONENTS = {
    'hope-runner': <HopeGame standalone />,
    'flappy-hope': <FlappyHope />,
    'paper-snake': <PaperSnake />,
    'whack-hope': <WhackHope />,
    'brick-breaker': <BrickBreaker />,
    'memory-match': <MemoryMatch />,
    'archery': <ArcheryRange />,
    'hope-blaster': <HopeBlaster />,
    'hope-racer': <HopeRacer />,
    'hope-dash-3d': <HopeDash3D />,
}

export function GamePage({ slug }) {
    const game = GAMES.find((g) => g.slug === slug)
    const [best] = useState(() => (game ? readBest(game.bestKey) : 0))

    if (!game) {
        return (
            <section className="hub-section">
                <div className="wrap">
                    <a className="hub-back" href="#/games">← All games</a>
                    <h1 className="hub-title">No such game<em>.</em></h1>
                    <p className="hub-lead">Hope looked everywhere. That game either doesn’t exist yet, or it escaped.</p>
                    <a className="text-link solid" href="#/games">Browse the arcade <span className="arr" aria-hidden="true">↗</span></a>
                </div>
            </section>
        )
    }

    const others = GAMES.filter((g) => g.slug !== slug)

    return (
        <section className="hub-section">
            <div className="wrap">
                <a className="hub-back" href="#/games">← All games</a>
                <div className="game-page-head">
                    <div>
                        <p className="sec-eyebrow">{game.genre}</p>
                        <h1 className="game-page-title">{game.title}</h1>
                        <p className="game-page-pitch">{game.pitch}</p>
                    </div>
                    <div className="game-page-best">
                        <span className="game-hud-label">Your best</span>
                        <span className="game-page-best-num">{best}</span>
                        <span className="game-page-controls">{game.controls}</span>
                    </div>
                </div>

                {GAME_COMPONENTS[slug]}

                <h2 className="hub-related-title">More games</h2>
                <div className="hub-related-grid">
                    {others.map((g) => (
                        <a key={g.slug} className="hub-related-card" href={`#/game/${g.slug}`}>
                            <span className="hub-genre">{g.genre}</span>
                            <span className="hub-related-name">{g.title}</span>
                            <span className="hub-card-controls">{g.controls}</span>
                            <span className="text-link solid">Play <span className="arr" aria-hidden="true">↗</span></span>
                        </a>
                    ))}
                </div>
            </div>
        </section>
    )
}
