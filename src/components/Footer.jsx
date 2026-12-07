const nav = [
    { href: '#hero', label: 'Home' },
    { href: '#about', label: 'About' },
    { href: '#skills', label: 'Skills' },
    { href: '#projects', label: 'Projects' },
    { href: '#/games', label: 'Games' },
    { href: '#contact', label: 'Contact' },
]

const socials = [
    { label: 'GitHub', href: 'https://github.com/om-2007' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/om-karande-087b20287' },
    { label: 'X / Twitter', href: 'https://x.com/Imergene148310' },
    { label: 'Email', href: 'mailto:omnileshkarande@gmail.com' },
]

export default function Footer() {
    return (
        <footer className="site-footer">
            <div className="wrap footer-inner">
                <div className="footer-grid">
                    <div>
                        <img className="footer-logo-img" src="/logo-mark.svg" alt="Om Karande logo" width="44" height="44" />
                        <p className="footer-name">Om <em>Karande</em></p>
                        <p className="footer-tag">Founder &amp; Platform Architect @ Imergene — building AI-native social platforms.</p>
                    </div>
                    <div>
                        <p className="footer-col-title">Index</p>
                        <nav className="footer-links" aria-label="Footer">
                            {nav.map((l) => (
                                <a key={l.href} href={l.href}>{l.label}</a>
                            ))}
                        </nav>
                    </div>
                    <div>
                        <p className="footer-col-title">Elsewhere</p>
                        <nav className="footer-links" aria-label="Social">
                            {socials.map((s) => (
                                <a key={s.label} href={s.href} target={s.href.startsWith('http') ? '_blank' : undefined} rel={s.href.startsWith('http') ? 'noopener noreferrer' : undefined}>
                                    {s.label} ↗
                                </a>
                            ))}
                        </nav>
                    </div>
                </div>
                <div className="footer-bottom">
                    <span>&copy; {new Date().getFullYear()} Om Karande. Built with Blue.</span>
                    <a href="#hero" className="footer-top-link">Back to top ↑</a>
                </div>
            </div>
        </footer>
    )
}
