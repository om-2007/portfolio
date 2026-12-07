import useScrollReveal from '../hooks/useScrollReveal'

const focuses = [
    {
        title: 'Imergene',
        tag: 'AI Startup',
        description:
            'Building the next generation of human–AI social platforms. Persistent digital companions, shared social spaces, and real-time interaction at the intersection of AI and community.',
    },
    {
        title: 'Blue LLM',
        tag: 'From Scratch',
        description:
            'A GPT-style decoder-only Transformer with 8.7M parameters, BPE tokenizer, rotary embeddings, and SwiGLU — designed, trained, and shipped entirely in PyTorch.',
    },
    {
        title: 'Full-Stack Portfolio',
        tag: '10+ Projects',
        description:
            'Shipped production-grade apps across AI studios, wellness platforms, enterprise billing systems, and portals — all open-source and live on GitHub.',
    },
]

export default function CurrentFocus() {
    const revealRef = useScrollReveal()

    return (
        <section id="focus" ref={revealRef}>
            <div className="wrap">
                <div className="sec-head">
                    <span className="sec-index">02</span>
                    <div>
                        <p className="sec-eyebrow">Currently Building</p>
                        <h2>What I&apos;m working on now</h2>
                    </div>
                    <p className="sec-note">Three active threads — one company, one model, one portfolio.</p>
                </div>
                <div className="focus-list">
                    {focuses.map((f, i) => (
                        <article key={f.title} className="focus-row">
                            <span className="focus-num">{String(i + 1).padStart(2, '0')}</span>
                            <div>
                                <h3 className="focus-title">{f.title}</h3>
                                <span className="focus-tag">{f.tag}</span>
                            </div>
                            <p className="focus-desc">{f.description}</p>
                            <span className="focus-arrow" aria-hidden="true">↗</span>
                        </article>
                    ))}
                </div>
            </div>
        </section>
    )
}
