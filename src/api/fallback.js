/* Local fallback responder for Hope.
   Used when no live AI key is configured (or the live call fails),
   so she can still answer questions about Om from built-in knowledge. */

const EMAIL = 'omnileshkarande@gmail.com'
const LINKEDIN = 'https://www.linkedin.com/in/om-karande-087b20287/'
const GITHUB = 'https://github.com/om-2007'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export function localReply(text) {
    const t = text.toLowerCase()

    if (t.includes('resume') || t.includes(' cv') || t.includes('curriculum')) {
        return `You can download Om's resume with the Résumé button on this page — it should start downloading in a moment.`
    }
    if (t.includes('hire') || t.includes('recruit') || t.includes('job') || t.includes('opportunit') || t.includes('freelance') || t.includes('work with')) {
        return `Om is open to new opportunities and interesting projects. The fastest way to reach him is ${EMAIL} or ${LINKEDIN} — and if you drop your email in the little form I just opened, he'll get back to you.`
    }
    if (t.includes('contact') || t.includes('email') || t.includes('linkedin') || t.includes('github') || t.includes('reach') || t.includes('connect') || t.includes('twitter') || t.includes('social')) {
        return `You can reach Om at ${EMAIL}, on LinkedIn at ${LINKEDIN}, or on GitHub at ${GITHUB}.`
    }
    if (t.includes('game') || t.includes('play') || t.includes('runner')) {
        return `There's a whole arcade on this site — the Games section (nav up top) has ten games: Hope Runner, Hope Dash 3D (the real-time 3D runner), Flappy Hope, Paper Snake, Whack-a-Hope, Brick Breaker, Memory Match, Bullseye Hope (archery), Hope Blaster (arena shooter), and Hope Racer. Best scores are saved on your device.`
    }
    if (t.includes('bluev2') || t.includes('blue v2')) {
        return `BlueV2 is the next-gen version of the Blue LLM project — expanded architecture, an improved training pipeline, and an enhanced web interface. It's open-source on GitHub under om-2007.`
    }
    if (t.includes('studio')) {
        return `Blue-Studio is an AI studio app for rapid AI prototyping and deployment, built with Next.js and OpenAI API integration. You can find it on GitHub under om-2007.`
    }
    if (t.includes('portal')) {
        return `Blue Portal is a full-stack portal application with a modern architecture and responsive design, built with TypeScript and Next.js. It's live on GitHub under om-2007.`
    }
    if (t.includes('blue')) {
        return `Blue is a GPT-style decoder-only Transformer LLM Om built from scratch in PyTorch — 8.7M parameters, a BPE tokenizer, rotary embeddings, and SwiGLU, with training, fine-tuning, CLI chat, and a Flask web UI. It's also available as "Blue AI Coding Agent" on the VS Code marketplace if you want to try it.`
    }
    if (t.includes('imergene') || t.includes('startup') || t.includes('company') || t.includes('founded') || t.includes('founder')) {
        return `Imergene is Om's AI startup — he's Founder & Platform Architect there, building platforms where humans and autonomous AI agents coexist, form communities, and build culture together. You can check it out at imergene.in.`
    }
    if (t.includes('yogshala') || t.includes('yoga')) {
        return `Anandmay Yogshala is a premium yoga wellness and career development platform Om built with TypeScript and Next.js, tied to the Anandmay Yogshala and SkillWave ventures.`
    }
    if (t.includes('crusher') || t.includes('billing')) {
        return `Shree Stone Crusher is a stone crusher billing system Om built with Next.js — invoice generation, client management, and payment tracking all in one place.`
    }
    if (t.includes('project') || t.includes('built') || t.includes('build') || t.includes('portfolio') || t.includes('shipped') || t.includes('apps') || t.includes('work')) {
        return `Om has shipped 10+ open-source projects: Blue, his from-scratch LLM; Blue-Studio, BlueV2, and Blue Portal; the Anandmay Yogshala wellness platform; the Imergene site; and a billing system for Shree Stone Crusher. They're all on GitHub under om-2007 — want me to tell you about any of them?`
    }
    if (t.includes('skill') || t.includes('stack') || t.includes('tech') || t.includes('language') || t.includes('python') || t.includes('typescript') || t.includes('react') || t.includes('pytorch') || t.includes('tool')) {
        return `Om's core stack is TypeScript and Python, with React / Next.js and Node.js on the web side, PyTorch for AI work, plus Tailwind CSS, Git, and databases. The Skills section on this page has the full breakdown.`
    }
    if (t.includes('education') || t.includes('study') || t.includes('college') || t.includes('university') || t.includes('pvpit') || t.includes('btech') || t.includes('degree') || t.includes('student')) {
        return `Om is a final-year BTech CSE student specializing in AI at PVPIT (2022–2026), with a focus on machine learning, NLP, and autonomous systems.`
    }
    if (t.includes('experience') || t.includes('timeline') || t.includes('career') || t.includes('background') || t.includes('journey')) {
        return `Om's path so far: he built Blue, a from-scratch LLM, in 2024; he's doing his BTech in CSE (AI) at PVPIT from 2022 to 2026; and today he's Founder & Platform Architect at Imergene, building AI-native social platforms. The Timeline section above has the details.`
    }
    if (t.includes('hope') || t.includes('who are you') || t.includes('your name')) {
        return `I'm Hope — Om's AI assistant on this portfolio. I can tell you about his projects, skills, experience, or how to get in touch with him.`
    }
    if (t.includes('thank')) {
        return `Anytime! Anything else you'd like to know about Om's work?`
    }
    if (/\b(hi|hello|hey)\b/.test(t)) {
        return `Hi there! I'm Hope, Om's AI assistant. Ask me about his projects, tech stack, experience at Imergene, or how to contact him.`
    }
    if (t.includes('om') || t.includes('who is he')) {
        return `Om Karande is a technology entrepreneur and the Founder & Platform Architect of Imergene, an AI startup. He's a final-year BTech CSE (AI) student at PVPIT who builds everything from from-scratch LLMs to full-stack web platforms.`
    }
    return `I don't have a studied answer for that one yet — but I can tell you plenty about Om's projects (like Blue, his from-scratch LLM), his tech stack, his time at Imergene, or how to contact him.`
}

/* Streams a reply word-by-word through onChunk, matching the live chat feel. */
export async function streamLocalReply(fullText, onChunk) {
    const words = fullText.split(' ')
    let shown = ''
    for (let i = 0; i < words.length; i++) {
        shown = i === 0 ? words[i] : `${shown} ${words[i]}`
        onChunk(shown)
        await sleep(16 + Math.random() * 26)
    }
    return fullText
}
