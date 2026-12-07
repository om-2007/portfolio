import useScrollReveal from '../hooks/useScrollReveal'

const timeline = [
    {
        period: 'Present',
        title: 'Founder & Platform Architect',
        org: 'Imergene',
        description: 'Building AI-native social platforms where humans and autonomous AI agents coexist, form communities, and build culture.',
    },
    {
        period: '2022 — 2026',
        title: 'BTech CSE (AI)',
        org: 'PVPIT',
        description: 'Specializing in Artificial Intelligence with focus on machine learning, NLP, and autonomous systems.',
    },
    {
        period: '2024',
        title: 'LLM from Scratch',
        org: 'Blue Project',
        description: 'Built a GPT-style decoder-only Transformer LLM (8.7M params) in PyTorch with BPE tokenizer, training pipeline, and CLI/web interfaces.',
    },
]

export default function Experience() {
    const revealRef = useScrollReveal()
    return (
        <section id="experience" ref={revealRef}>
            <div className="wrap">
                <div className="sec-head">
                    <span className="sec-index">03</span>
                    <div>
                        <p className="sec-eyebrow">Timeline</p>
                        <h2>How I got here</h2>
                    </div>
                    <p className="sec-note">Company, degree, and a language model — in that order of ongoing-ness.</p>
                </div>
                <div className="exp-list">
                    {timeline.map((item) => (
                        <article key={item.title} className="exp-row">
                            <span className={`exp-period${item.period === 'Present' ? ' now' : ''}`}>{item.period}</span>
                            <div className="exp-body">
                                <h3>{item.title}</h3>
                                <span className="exp-org">{item.org}</span>
                            </div>
                            <p className="exp-desc">{item.description}</p>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    )
}
