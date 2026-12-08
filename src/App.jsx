import { useState, useCallback, useEffect, useRef } from 'react'
import Hero from './components/Hero'
import CurrentFocus from './components/CurrentFocus'
import About from './components/About'
import Skills from './components/Skills'
import Experience from './components/Experience'
import Projects from './components/Projects'
import Contact from './components/Contact'
import Footer from './components/Footer'
import HopeRobot from './components/HopeRobot'
import Feedback from './components/Feedback'
import ScrollToTop from './components/ScrollToTop'
import GamesHub, { GamePage } from './games/GamesHub'
import './chat.css'
import './App.css'

function parseRoute() {
    const h = window.location.hash
    if (h.startsWith('#/game/')) return { name: 'game', slug: h.slice('#/game/'.length) }
    if (h.startsWith('#/games')) return { name: 'hub' }
    return { name: 'home' }
}

function App() {
    const [mobileOpen, setMobileOpen] = useState(false)
    const [route, setRoute] = useState(parseRoute)
    const [activeSection, setActiveSection] = useState('hero')
    const [scrolled, setScrolled] = useState(false)
    const [progress, setProgress] = useState(0)
    const [moreOpen, setMoreOpen] = useState(false)
    const moreRef = useRef(null)

    const toggleMobile = useCallback(() => setMobileOpen(prev => !prev), [])
    const closeMobile = useCallback(() => setMobileOpen(false), [])

    useEffect(() => {
        const onHash = () => setRoute(parseRoute())
        window.addEventListener('hashchange', onHash)
        return () => window.removeEventListener('hashchange', onHash)
    }, [])

    useEffect(() => {
        if (route.name !== 'home') {
            window.scrollTo(0, 0)
            return
        }
        const h = window.location.hash
        if (!h || h === '#/' || h === '#') {
            window.scrollTo(0, 0)
            return
        }
        if (!h.startsWith('#/')) {
            requestAnimationFrame(() => {
                document.querySelector(h)?.scrollIntoView({ behavior: 'smooth' })
            })
        }
    }, [route])

    useEffect(() => {
        document.body.style.overflow = mobileOpen ? 'hidden' : ''
        return () => { document.body.style.overflow = '' }
    }, [mobileOpen])

    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') { closeMobile(); setMoreOpen(false) }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [closeMobile])

    /* close the "More" dropdown on outside click or navigation */
    useEffect(() => {
        if (!moreOpen) return
        const onDown = (e) => {
            if (moreRef.current && !moreRef.current.contains(e.target)) setMoreOpen(false)
        }
        document.addEventListener('pointerdown', onDown)
        return () => document.removeEventListener('pointerdown', onDown)
    }, [moreOpen])

    useEffect(() => { setMoreOpen(false) }, [route])

    /* scroll-spy for the homepage sections */
    useEffect(() => {
        if (route.name !== 'home') return
        const ids = ['hero', 'about', 'focus', 'experience', 'skills', 'projects', 'contact']
        const observer = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (entry.isIntersecting) setActiveSection(entry.target.id)
            }
        }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 })
        ids.forEach((id) => {
            const el = document.getElementById(id)
            if (el) observer.observe(el)
        })
        return () => observer.disconnect()
    }, [route])

    /* masthead shadow + reading progress bar */
    useEffect(() => {
        let raf = 0
        const onScroll = () => {
            cancelAnimationFrame(raf)
            raf = requestAnimationFrame(() => {
                const y = window.scrollY
                setScrolled((prev) => {
                    const next = y > 8
                    return prev === next ? prev : next
                })
                const max = document.documentElement.scrollHeight - window.innerHeight
                setProgress(max > 0 ? Math.round((y / max) * 1000) / 10 : 0)
            })
        }
        onScroll()
        window.addEventListener('scroll', onScroll, { passive: true })
        return () => {
            window.removeEventListener('scroll', onScroll)
            cancelAnimationFrame(raf)
        }
    }, [route])

    const activeKey = route.name !== 'home' ? 'games' : activeSection

    const navLinks = [
        { href: '#about', label: 'About', index: '01', key: 'about' },
        { href: '#focus', label: 'Focus', index: '02', key: 'focus' },
        { href: '#experience', label: 'Timeline', index: '03', key: 'experience' },
        { href: '#skills', label: 'Skills', index: '04', key: 'skills' },
        { href: '#projects', label: 'Projects', index: '05', key: 'projects' },
        { href: '#/games', label: 'Games', index: '06', key: 'games' },
        { href: '#contact', label: 'Contact', index: '07', key: 'contact' },
    ]
    /* Desktop order follows the section numbers (01–07) on the page, so the
       visible sequence never jumps: About (01) → More (02–04) → Projects (05)
       · Games (06) · Contact (07). The mobile menu lists all seven in order. */
    const beforeMoreLinks = navLinks.filter((l) => ['about'].includes(l.key))
    const afterMoreLinks = navLinks.filter((l) => ['projects', 'games', 'contact'].includes(l.key))
    const moreLinks = navLinks.filter((l) => ['focus', 'experience', 'skills'].includes(l.key))
    const moreRange = `${moreLinks[0].index}–${moreLinks[moreLinks.length - 1].index}`
    const moreActive = moreLinks.some((l) => l.key === activeKey)

    const renderNavLink = (l) => (
        <a
            key={l.href}
            href={l.href}
            className={activeKey === l.key ? 'active' : undefined}
            aria-current={activeKey === l.key ? 'true' : undefined}
        >
            <i>{l.index}</i>{l.label}
        </a>
    )

    return (
        <>
            <div className="scroll-progress" style={{ width: `${progress}%` }} aria-hidden="true" />
            <header className={`masthead${scrolled ? ' scrolled' : ''}`}>
                <div className="masthead-inner">
                    <a className="brand" href="#hero" aria-label="Om Karande — home">
                        <img className="brand-logo" src="/logo-mark.svg" alt="" width="38" height="38" />
                        <span className="brand-word">Om Karande<small>Web Developer</small></span>
                    </a>
                    <nav className="main-nav" aria-label="Primary">
                        {beforeMoreLinks.map(renderNavLink)}
                        <div className="nav-more" ref={moreRef}>
                            <button
                                type="button"
                                className={`nav-more-btn${moreActive ? ' active' : ''}`}
                                aria-haspopup="menu"
                                aria-expanded={moreOpen}
                                aria-current={moreActive ? 'true' : undefined}
                                aria-label={`More sections: ${moreLinks.map((l) => l.label).join(', ')}`}
                                onClick={() => setMoreOpen((open) => !open)}
                            >
                                <i className="nav-more-index" aria-hidden="true">{moreRange}</i>More <span className="chev" aria-hidden="true">▾</span>
                            </button>
                            {moreOpen && (
                                <div className="nav-dropdown" role="menu">
                                    {moreLinks.map(l => (
                                        <a
                                            key={l.href}
                                            href={l.href}
                                            role="menuitem"
                                            className={activeKey === l.key ? 'active' : undefined}
                                            aria-current={activeKey === l.key ? 'true' : undefined}
                                            onClick={() => setMoreOpen(false)}
                                        >
                                            <span>{l.label}</span><i>{l.index}</i>
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>
                        {afterMoreLinks.map(renderNavLink)}
                    </nav>
                    <a className="nav-status" href="#contact"><span className="dot" aria-hidden="true" />Available for work</a>
                    <button
                        className={`menu-btn${mobileOpen ? ' active' : ''}`}
                        onClick={toggleMobile}
                        aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                        aria-expanded={mobileOpen}
                    >
                        <span /><span /><span />
                    </button>
                </div>
            </header>
            <div className={`mobile-overlay${mobileOpen ? ' open' : ''}`} aria-hidden={!mobileOpen}>
                <nav aria-label="Mobile">
                    {navLinks.map(l => (
                        <a key={l.href} href={l.href} onClick={closeMobile} className={activeKey === l.key ? 'active' : undefined}>
                            <span>{l.label}</span><i>{l.index}</i>
                        </a>
                    ))}
                </nav>
            </div>
            {route.name === 'hub' && <GamesHub />}
            {route.name === 'game' && <GamePage key={route.slug} slug={route.slug} />}
            {route.name === 'home' && (
                <main>
                    <Hero />
                    <About />
                    <CurrentFocus />
                    <Experience />
                    <Skills />
                    <Projects />
                    <Contact />
                </main>
            )}
            <Footer />
            <HopeRobot />
            <Feedback />
            <ScrollToTop />
        </>
    )
}

export default App
