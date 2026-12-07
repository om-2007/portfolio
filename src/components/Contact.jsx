import useScrollReveal from '../hooks/useScrollReveal'

const socials = [
    { label: 'GitHub', handle: '@om-2007', href: 'https://github.com/om-2007' },
    { label: 'LinkedIn', handle: 'Om Karande', href: 'https://www.linkedin.com/in/om-karande-087b20287' },
    { label: 'X / Twitter', handle: '@Imergene148310', href: 'https://x.com/Imergene148310' },
]

export default function Contact() {
    const revealRef = useScrollReveal()
    return (
        <section id="contact" className="contact-bleed" ref={revealRef}>
            <div className="contact-band">
                <div className="wrap">
                    <div className="sec-head">
                        <span className="sec-index">07</span>
                        <div>
                            <p className="sec-eyebrow">Get In Touch</p>
                            <h2 className="contact-title" style={{ marginBottom: 0 }}>Say <em>hello.</em></h2>
                        </div>
                        <p className="sec-note">Open to new opportunities<br />and interesting projects.</p>
                    </div>
                    <p className="contact-text">
                        I&apos;m always open to new opportunities and interesting projects.
                        Feel free to reach out!
                    </p>
                    <a href="mailto:omnileshkarande@gmail.com" className="contact-email">
                        omnileshkarande@gmail.com
                    </a>
                    <div className="contact-actions">
                        <a href="mailto:omnileshkarande@gmail.com" className="btn primary">Say Hello ↗</a>
                        <a href="https://www.linkedin.com/in/om-karande-087b20287" target="_blank" rel="noopener noreferrer" className="btn secondary">LinkedIn ↗</a>
                    </div>
                    <div className="social-rows">
                        {socials.map((s) => (
                            <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="social-row">
                                <span>{s.label} — {s.handle}</span>
                                <span className="arr" aria-hidden="true">↗</span>
                            </a>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    )
}
