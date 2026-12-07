import useScrollReveal from '../hooks/useScrollReveal'

const skills = [
    { name: 'TypeScript', level: 88 },
    { name: 'Python', level: 85 },
    { name: 'React / Next.js', level: 90 },
    { name: 'Node.js', level: 80 },
    { name: 'PyTorch', level: 75 },
    { name: 'Git', level: 85 },
    { name: 'Tailwind CSS', level: 88 },
    { name: 'Databases', level: 70 },
]

export default function Skills() {
    const revealRef = useScrollReveal()
    return (
        <section id="skills" ref={revealRef}>
            <div className="wrap">
                <div className="sec-head">
                    <span className="sec-index">04</span>
                    <div>
                        <p className="sec-eyebrow">Skills &amp; Technologies</p>
                        <h2>The working stack</h2>
                    </div>
                    <p className="sec-note">Levels earned in production, not tutorials.</p>
                </div>
                <div className="skills-list">
                    {skills.map((skill, i) => (
                        <div key={skill.name} className="skill-row">
                            <div className="skill-row-head">
                                <span className="skill-name">
                                    <span className="skill-idx">{String(i + 1).padStart(2, '0')}</span>
                                    {skill.name}
                                </span>
                                <span className="skill-pct">{skill.level}%</span>
                            </div>
                            <div className="skill-track" role="img" aria-label={`${skill.name}: ${skill.level} percent`}>
                                <div className="skill-fillbar" style={{ width: `${skill.level}%` }} />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    )
}
