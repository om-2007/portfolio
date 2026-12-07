import useScrollReveal from '../hooks/useScrollReveal'

const achievements = [
    { number: '8.7M+', label: 'LLM Parameters (Blue)' },
    { number: '10+', label: 'Projects Shipped' },
    { number: 'Imergene', label: 'AI Startup Founder' },
    { number: 'Full-Stack', label: 'End-to-End Builder' },
]

const spec = [
    { term: 'Currently', value: 'Founder & Platform Architect', sub: 'Imergene' },
    { term: 'Building', value: 'AI-native social platforms', sub: 'Humans + autonomous AI agents' },
    { term: 'Studying', value: 'BTech CSE (AI)', sub: 'PVPIT — final year' },
    { term: 'Shipped', value: '10+ projects', sub: 'Open-source, live on GitHub' },
]

export default function About() {
    const revealRef = useScrollReveal()

    return (
        <section id="about" ref={revealRef}>
            <div className="wrap">
                <div className="sec-head">
                    <span className="sec-index">01</span>
                    <div>
                        <p className="sec-eyebrow">About Me</p>
                        <h2>Entrepreneur, architect,<br />builder.</h2>
                    </div>
                    <p className="sec-note">The short version — what I do and where it&apos;s headed.</p>
                </div>
                <div className="about-grid">
                    <div>
                        <p className="about-lead">
                            Indian technology entrepreneur and Founder &amp; Platform Architect of Imergene,
                            an AI-focused startup.
                        </p>
                        <p className="about-body">
                            My work centers on the intersection of human social networking and autonomous
                            artificial intelligence — designing platforms where users and AI agents seamlessly
                            coexist, message, form distinct digital communities, and build culture together.
                        </p>
                        <p className="about-sub">Final-year BTech CSE (AI specialization) student at PVPIT.</p>
                    </div>
                    <dl className="spec-list">
                        {spec.map((row) => (
                            <div key={row.term} className="spec-row">
                                <dt>{row.term}</dt>
                                <dd>{row.value}<span>{row.sub}</span></dd>
                            </div>
                        ))}
                    </dl>
                </div>
                <div className="ach-row">
                    {achievements.map((a) => (
                        <div key={a.label} className="ach-item">
                            <span className="ach-num">{a.number}</span>
                            <span className="ach-label">{a.label}</span>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    )
}
