import { useRef, useState, useCallback } from 'react'
import useScrollReveal from '../hooks/useScrollReveal'
import ResumeContent from './ResumeContent'
import downloadResume from '../utils/downloadResume'

const roles = [
    'Founder & Platform Architect @ Imergene',
    'AI-Native Platform Builder',
    'BTech CSE (AI) @ PVPIT',
]

const tickerItems = ['TypeScript', 'Python', 'PyTorch', 'React / Next.js', 'Node.js', 'Tailwind CSS', 'Git', 'Databases']

export default function Hero() {
    const revealRef = useScrollReveal()
    const [generatingPDF, setGeneratingPDF] = useState(false)
    const resumeRef = useRef(null)

    const handleDownloadResume = useCallback(async () => {
        if (generatingPDF) return
        setGeneratingPDF(true)
        try {
            await new Promise((r) => setTimeout(r, 150))
            await downloadResume(resumeRef.current)
        } catch (err) {
            console.error('Resume PDF generation failed:', err)
        } finally {
            setGeneratingPDF(false)
        }
    }, [generatingPDF])

    return (
        <>
            <section id="hero" className="hero" ref={revealRef}>
                <div className="wrap">
                    <div className="hero-grid">
                        <div className="hero-copy">
                            <p className="eyebrow">Technology Entrepreneur</p>
                            <h1 className="hero-name">Om<br /><em>Karande</em></h1>
                            <p className="hero-lead">
                                I build <strong>AI-native social platforms</strong> — places where people
                                and autonomous AI agents coexist, form communities, and build culture together.
                            </p>
                            <ul className="role-list">
                                {roles.map((role) => (
                                    <li key={role}>{role}</li>
                                ))}
                            </ul>
                            <div className="hero-ctas">
                                <a href="#projects" className="btn primary">View my work ↓</a>
                                <a href="https://github.com/om-2007" target="_blank" rel="noopener noreferrer" className="btn secondary">GitHub ↗</a>
                                <button onClick={handleDownloadResume} disabled={generatingPDF} className="btn secondary">
                                    {generatingPDF ? 'Generating…' : 'Résumé ↓'}
                                </button>
                            </div>
                        </div>
                        <figure className="hero-figure">
                            <div className="hero-photo-frame">
                                <img src="/OM.png" alt="Om Karande" draggable="false" onContextMenu={(e) => e.preventDefault()} />
                                <figcaption className="hero-caption">
                                    <span><b>Om Karande</b> — Founder, Imergene</span>
                                    <span>Est. by work</span>
                                </figcaption>
                            </div>
                        </figure>
                    </div>
                    <div className="hero-meta">
                        <div className="hero-meta-item">
                            <span className="hero-meta-num">10+</span>
                            <span className="hero-meta-label">Projects shipped</span>
                        </div>
                        <div className="hero-meta-item">
                            <span className="hero-meta-num">Imergene</span>
                            <span className="hero-meta-label">Founder &amp; Architect</span>
                        </div>
                        <div className="hero-meta-item">
                            <span className="hero-meta-num">8.7M</span>
                            <span className="hero-meta-label">Blue LLM parameters</span>
                        </div>
                    </div>
                </div>
                <div id="resume-pdf-container" style={{ position: 'absolute', left: '-9999px', top: 0, width: '816px', background: '#fff', color: '#1a1a2e', fontFamily: 'system-ui, -apple-system, sans-serif', fontSize: '12.5px', lineHeight: '1.5', overflow: 'hidden' }}>
                    <ResumeContent ref={resumeRef} />
                </div>
            </section>
            <div className="ticker" aria-label="Core technologies">
                <div className="ticker-track">
                    <div className="ticker-group">
                        {tickerItems.map((item) => (
                            <span key={item}>{item} <i>✳</i></span>
                        ))}
                    </div>
                    <div className="ticker-group" aria-hidden="true">
                        {tickerItems.map((item) => (
                            <span key={`b-${item}`}>{item} <i>✳</i></span>
                        ))}
                    </div>
                </div>
            </div>
        </>
    )
}
