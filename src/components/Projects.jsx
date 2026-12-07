import useScrollReveal from '../hooks/useScrollReveal'

const projects = [
    {
        title: 'Blue',
        description: 'GPT-style decoder-only Transformer LLM built from scratch in PyTorch with 8.7M parameters. Features BPE tokenizer, training, fine-tuning, CLI chat, and Flask web UI.',
        tags: ['Python', 'PyTorch', 'Transformer', 'LLM'],
        repo: 'https://github.com/om-2007/Blue',
    },
    {
        title: 'Blue-Studio',
        description: 'AI Studio application deployment with OpenAI API integration. Built with Next.js for rapid AI app prototyping and deployment.',
        tags: ['TypeScript', 'Next.js', 'OpenAI', 'AI'],
        repo: 'https://github.com/om-2007/Blue-Studio',
    },
    {
        title: 'Anandmay Yogshala',
        description: 'Premium yoga wellness and career development platform with Anandmay Yogshala and SkillWave ventures.',
        tags: ['TypeScript', 'Next.js', 'Full-Stack'],
        repo: 'https://github.com/om-2007/anandmay-yogshala',
        live: 'https://anandmay-yogshala.vercel.app',
    },
    {
        title: 'BlueV2',
        description: 'Next-gen version of the Blue LLM project with expanded architecture, improved training pipeline, and enhanced web interface.',
        tags: ['Python', 'TypeScript', 'PyTorch', 'LLM'],
        repo: 'https://github.com/om-2007/BlueV2',
    },
    {
        title: 'Blue Portal',
        description: 'Full-stack portal application with modern architecture and responsive design.',
        tags: ['TypeScript', 'Next.js', 'Full-Stack'],
        repo: 'https://github.com/om-2007/blue-portal',
        live: 'https://blue-portal-blond.vercel.app',
    },
    {
        title: 'Imergene Site',
        description: 'Multi-language site built with TypeScript and Java featuring a robust backend architecture.',
        tags: ['TypeScript', 'Java', 'Web'],
        repo: 'https://github.com/om-2007/Imergene-site',
        live: 'https://www.imergene.in/',
    },
    {
        title: 'Shree Stone Crusher',
        description: 'Stone crusher billing system with invoice generation, client management, and payment tracking.',
        tags: ['TypeScript', 'Next.js', 'Billing'],
        repo: 'https://github.com/om-2007/Shree-Stone-Crusher',
        live: 'https://shree-stone-crusher.vercel.app',
    },
]

function ProjectLinks({ project, solid = false }) {
    return (
        <div className="proj-links2">
            <a href={project.repo} target="_blank" rel="noopener noreferrer" className={`text-link${solid ? ' solid' : ''}`}>
                Code <span className="arr" aria-hidden="true">↗</span>
            </a>
            {project.live && (
                <a href={project.live} target="_blank" rel="noopener noreferrer" className="text-link">
                    Live <span className="arr" aria-hidden="true">↗</span>
                </a>
            )}
        </div>
    )
}

export default function Projects() {
    const revealRef = useScrollReveal()
    const [featured, ...rest] = projects

    return (
        <section id="projects" ref={revealRef}>
            <div className="wrap">
                <div className="sec-head">
                    <span className="sec-index">05</span>
                    <div>
                        <p className="sec-eyebrow">Featured Projects</p>
                        <h2>Selected work</h2>
                    </div>
                    <p className="sec-note">{projects.length} projects — every one open-source on GitHub.</p>
                </div>

                <article className="proj-featured">
                    <div>
                        <span className="proj-featured-tag">Featured — 01</span>
                        <h3><a href={featured.repo} target="_blank" rel="noopener noreferrer">{featured.title}</a></h3>
                        <p className="proj-featured-desc">{featured.description}</p>
                        <ProjectLinks project={featured} solid />
                    </div>
                    <div className="proj-side">
                        <div className="proj-tags">
                            {featured.tags.map((tag) => (
                                <span key={tag} className="tag">{tag}</span>
                            ))}
                        </div>
                        <p className="proj-count">DECODER-ONLY · 8.7M PARAMS · PYTORCH</p>
                    </div>
                </article>

                <div className="proj-list">
                    {rest.map((project, i) => (
                        <article key={project.title} className="proj-row">
                            <span className="proj-idx">{String(i + 2).padStart(2, '0')}</span>
                            <div>
                                <h3 className="proj-title">{project.title}</h3>
                                <p className="proj-desc">{project.description}</p>
                            </div>
                            <div className="proj-tags proj-tags-cell" style={{ marginBottom: 0 }}>
                                {project.tags.map((tag) => (
                                    <span key={tag} className="tag">{tag}</span>
                                ))}
                            </div>
                            <ProjectLinks project={project} />
                        </article>
                    ))}
                </div>
            </div>
        </section>
    )
}
