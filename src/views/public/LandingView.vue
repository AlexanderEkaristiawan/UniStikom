<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { STATIC_CATEGORIES } from '@/utils/constants'

const auth = useAuthStore()

const categoryObserver = ref(null)

onMounted(() => {
  categoryObserver.value = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible')
          categoryObserver.value.unobserve(entry.target)
        }
      })
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  )

  document.querySelectorAll('.reveal').forEach(el => categoryObserver.value.observe(el))
})

onBeforeUnmount(() => {
  categoryObserver.value?.disconnect()
})
</script>

<template>
  <div class="landing">
    <!-- HERO -->
    <section class="hero">
      <div class="hero-copy">
  
      <h1 class="hero-title">
        <span class="line"><span class="line-inner">Stuck on something?</span></span>
        <span class="line"><span class="line-inner accent">Ask a senior.</span></span>
        <span class="line"><span class="line-inner">Or be the senior.</span></span>
      </h1>
      <p class="hero-lede">
        UniStikom pairs STIKOM Bali students with peer volunteers for coursework,
        tech setup, campus life, and the usual "where do I even start" questions.
      </p>
      <div class="hero-actions">
        <RouterLink v-if="auth.isAuthenticated" to="/dashboard" class="btn btn-primary">
          Open dashboard
        </RouterLink>
        <template v-else>
          <RouterLink to="/register" class="btn btn-primary">Sign up</RouterLink>
          <RouterLink to="/login" class="btn btn-ghost">I already have an account →</RouterLink>
        </template>
      </div>
      <div class="hero-proof"><span class="proof-avatars" aria-hidden="true"><i>U</i><i>U</i><i>U</i></span><span>Good questions deserve good people.</span></div>
      </div>
      <div class="hero-art" aria-hidden="true">
        <span class="art-orbit orbit-one"></span>
        <span class="art-orbit orbit-two"></span>
        <span class="art-shape shape-dot"></span>
        <span class="art-shape shape-diamond"></span>
        <span class="art-spark spark-one">✳</span>
        <span class="art-spark spark-two">✳</span>
        <div class="support-card main-card">
          <div class="card-topline"><span class="live-dot"></span> PEER SUPPORT <span class="card-menu">···</span></div>
          <div class="chat-bubble question-bubble">I’m stuck on my first database project.</div>
          <div class="chat-bubble answer-bubble">
            <span class="answer-avatar">A</span>
            <span><small>ANIS · SEMESTER 6</small>Let’s work through it together.</span>
          </div>
          <div class="card-bottom"><span>● &nbsp;Available this week</span><span class="card-arrow">↗</span></div>
        </div>
        <div class="mini-card mini-top"><span class="mini-icon book-icon">✎</span><span><strong>Coursework</strong><small>Learn it together</small></span></div>
        <div class="mini-card mini-bottom"><span class="mini-icon people-icon">＋</span><span><strong>Real students</strong><small>Here when you need</small></span></div>
        <svg class="art-loop" viewBox="0 0 500 470" fill="none">
          <path d="M53 291C45 165 126 63 248 53c120-10 218 70 219 181 1 101-76 174-173 176-80 2-136-51-134-116 2-53 42-89 91-87 33 2 57 23 62 49" stroke="currentColor" stroke-width="1.5" stroke-dasharray="5 8" />
          <circle cx="53" cy="291" r="5" fill="currentColor" />
          <circle cx="313" cy="256" r="5" fill="currentColor" />
        </svg>
      </div>
    </section>

    <!-- HOW IT WORKS -->
    <section class="how reveal">
      <header class="section-head">
        <h2 class="reveal-text">How it works</h2>
      </header>
      <ol class="steps">
        <li class="step reveal" style="--i: 0">
          <div>
            <h3 class="reveal-text">Sign up and verify</h3>
            <p class="reveal-text" style="--text-order: 1">Use your student ID and email. We send a 6-digit code, then you pick a password.</p>
          </div>
        </li>
        <li class="step reveal" style="--i: 1">
          <div>
            <h3 class="reveal-text">Ask, or offer to help</h3>
            <p class="reveal-text" style="--text-order: 1">Find a volunteer who knows your topic and is free when you are — or turn on your own volunteer profile.</p>
          </div>
        </li>
        <li class="step reveal" style="--i: 2">
          <div>
            <h3 class="reveal-text">Meet up and rate it</h3>
            <p class="reveal-text" style="--text-order: 1">Grab a free WITA slot, online or on campus. Afterwards, leave honest feedback so others know what to expect.</p>
          </div>
        </li>
      </ol>
    </section>

    <!-- CATEGORIES -->
    <section class="categories reveal">
      <header class="section-head">
        <h2 class="reveal-text">What people ask about</h2>
       
      </header>
      <div class="cat-grid">
        <article
          v-for="(cat, idx) in STATIC_CATEGORIES"
          :key="cat.id"
          class="cat reveal"
          :style="{ '--i': idx % 2 }"
        >
          <h3 class="reveal-text">{{ cat.name }}</h3>
          <p class="cat-desc reveal-text" style="--text-order: 1">{{ cat.description }}</p>
          <ul class="cat-tags reveal-text" style="--text-order: 2">
            <li v-for="ex in cat.examples" :key="ex">{{ ex }}</li>
          </ul>
        </article>
      </div>
    </section>

    <!-- FOOTNOTE -->
    <aside class="note reveal">
      <p class="reveal-text">
        <strong>Scope note.</strong>
        This is for academic, technical, and campus-life questions only. For counselling,
        medical, legal, financial, or emergency situations, contact STIKOM Bali Student Affairs.
        <RouterLink to="/code-of-conduct">Read the Code of Conduct →</RouterLink>
      </p>
    </aside>
  </div>
</template>

<style scoped>
/* ============================================================
   Layout primitives (unchanged)
   ============================================================ */
.landing {
  max-width: 1080px;
  margin: 0 auto;
  padding: 0 var(--space-4);
}

.hero {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(320px, 0.92fr);
  align-items: center;
  gap: clamp(2rem, 5vw, 4rem);
  min-height: 620px;
  padding: clamp(1.5rem, 3vw, 3rem) 0 clamp(3rem, 7vw, 5rem);
  max-width: none;
  isolation: isolate;
}

.landing {
  --landing-navy: #102b55;
  --landing-navy-soft: #244775;
  --color-accent: #2563eb;
  --color-accent-soft: #dbeafe;
}

:root[data-theme="dark"] .landing {
  --landing-navy: var(--color-text);
  --landing-navy-soft: var(--color-text-muted);
  --color-accent: #60a5fa;
  --color-accent-soft: #172554;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .landing {
    --landing-navy: var(--color-text);
    --landing-navy-soft: var(--color-text-muted);
    --color-accent: #60a5fa;
    --color-accent-soft: #172554;
  }
}

.hero-copy { position: relative; z-index: 2; max-width: 650px; }
.hero-title, .section-head h2, .step h3, .cat h3 { color: var(--landing-navy); }
.hero-title { font-size: clamp(2.6rem, 5.3vw, 4.5rem); }
.hero-title .accent { color: var(--color-accent); }
.eyebrow { display: flex; align-items: center; gap: 0.55rem; color: var(--landing-navy-soft); }
.eyebrow-dot, .live-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--color-accent); display: inline-block; box-shadow: 0 0 0 4px color-mix(in srgb, var(--color-accent) 12%, transparent); }
.hero-lede { max-width: 520px; }
.hero-proof { display: flex; align-items: center; gap: 0.7rem; color: var(--color-text-muted); font-size: 0.82rem; margin-top: 2rem; }
.proof-avatars { display: flex; padding-left: 3px; }
.proof-avatars i { display: grid; place-items: center; width: 24px; height: 24px; margin-left: -3px; border: 2px solid var(--color-bg); border-radius: 50%; background: var(--color-primary); color: white; font-style: normal; font-size: 0.6rem; font-weight: 800; }
.proof-avatars i:nth-child(2) { background: #2563eb; }
.proof-avatars i:nth-child(3) { background: var(--landing-navy-soft); }

.hero-art { position: relative; min-height: 450px; display: grid; place-items: center; color: var(--color-accent); }
.art-loop { position: absolute; inset: 50% auto auto 50%; width: min(120%, 500px); overflow: visible; transform: translate(-50%, -50%) rotate(-12deg); opacity: 0.43; }
.art-orbit { position: absolute; border: 1px solid color-mix(in srgb, var(--color-accent) 18%, transparent); border-radius: 50%; animation: orbitBreath 14s ease-in-out infinite; }
.orbit-one { width: 360px; height: 360px; }
.orbit-two { width: 440px; height: 440px; border-style: dashed; animation-delay: -7s; }
.art-shape { position: absolute; z-index: 1; animation: shapeFloat 12s ease-in-out infinite; }
.shape-dot { top: 14%; right: 15%; width: 18px; height: 18px; border-radius: 50%; background: #f4b95f; box-shadow: 0 0 0 8px rgb(244 185 95 / 12%); }
.shape-diamond { bottom: 17%; left: 10%; width: 20px; height: 20px; border: 2px solid var(--color-accent); transform: rotate(45deg); animation-delay: -4s; }
.art-spark { position: absolute; z-index: 1; color: #e1a849; font-size: 1.5rem; animation: sparkle 6s ease-in-out infinite; }
.spark-one { top: 21%; left: 15%; }.spark-two { right: 9%; bottom: 21%; font-size: 1rem; animation-delay: -3s; }
.support-card { position: relative; z-index: 2; width: min(100%, 365px); padding: 1.35rem; color: var(--color-text); background: var(--color-surface); border: 1px solid color-mix(in srgb, var(--color-border) 75%, white); border-radius: 18px; box-shadow: 0 26px 70px rgb(16 43 85 / 13%), 0 4px 14px rgb(16 43 85 / 7%); animation: cardFloat 12s ease-in-out infinite; }
.card-topline { display: flex; align-items: center; gap: 0.55rem; color: var(--landing-navy-soft); font-size: 0.64rem; font-weight: 800; letter-spacing: 0.12em; }
.card-menu { margin-left: auto; letter-spacing: 0.15em; font-size: 1rem; }
.chat-bubble { font-size: 0.86rem; line-height: 1.45; border-radius: 12px; }
.question-bubble { margin: 1.4rem 0 0.8rem 1.4rem; padding: 0.85rem 1rem; background: var(--color-surface-alt); color: var(--landing-navy); }
.answer-bubble { display: flex; gap: 0.7rem; align-items: center; padding: 0.85rem; background: color-mix(in srgb, var(--color-accent-soft) 62%, var(--color-surface)); }
.answer-bubble > span:last-child { display: grid; gap: 0.2rem; }
.answer-bubble small { color: var(--color-accent); font-size: 0.58rem; font-weight: 800; letter-spacing: 0.08em; }
.answer-avatar { display: grid; place-items: center; width: 34px; height: 34px; flex: 0 0 34px; border-radius: 10px; background: var(--color-accent); color: white; font-weight: 800; }
.card-bottom { display: flex; justify-content: space-between; align-items: center; padding-top: 1rem; margin-top: 1rem; border-top: 1px solid var(--color-border); font-size: 0.7rem; color: var(--color-text-muted); }
.card-bottom > span:first-child { color: var(--color-accent); }.card-arrow { display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: var(--landing-navy); color: white; font-size: 0.95rem; }
.mini-card { position: absolute; z-index: 3; display: flex; align-items: center; gap: 0.65rem; padding: 0.7rem 0.9rem; border: 1px solid var(--color-border); border-radius: 12px; background: var(--color-surface); box-shadow: 0 12px 28px rgb(16 43 85 / 10%); color: var(--color-text); animation: cardFloat 10s ease-in-out infinite reverse; }
.mini-card strong, .mini-card small { display: block; }.mini-card strong { color: var(--landing-navy); font-size: 0.75rem; }.mini-card small { margin-top: 0.15rem; color: var(--color-text-muted); font-size: 0.65rem; }
.mini-top { top: 17%; right: -2%; }.mini-bottom { bottom: 13%; left: -2%; animation-delay: -5s; }
.mini-icon { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 9px; background: var(--color-primary-soft); color: var(--color-primary-strong); font-size: 1rem; }.people-icon { background: var(--color-accent-soft); color: var(--color-accent); }

@keyframes cardFloat { 0%,100% { transform: translateY(0) rotate(-1deg); } 50% { transform: translateY(-10px) rotate(1deg); } }
@keyframes shapeFloat { 0%,100% { translate: 0 0; } 50% { translate: 0 -15px; } }
@keyframes orbitBreath { 0%,100% { scale: .97; opacity: .55; } 50% { scale: 1.04; opacity: 1; } }
@keyframes sparkle { 0%,100% { transform: scale(.8) rotate(0); opacity: .55; } 50% { transform: scale(1.15) rotate(35deg); opacity: 1; } }

.eyebrow {
  font-size: 0.75rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-muted, #6b7280);
  margin: 0 0 1.5rem;
  font-weight: 500;
}

.hero-title {
  font-size: clamp(2.4rem, 6vw, 4.25rem);
  line-height: 1.02;
  letter-spacing: -0.03em;
  font-weight: 700;
  margin: 0 0 1.75rem;
}

.hero-title-accent {
  color: var(--color-accent, #4f46e5);
  font-style: italic;
  font-weight: 600;
}

.hero-lede {
  font-size: clamp(1rem, 1.6vw, 1.15rem);
  line-height: 1.65;
  color: var(--color-muted, #4b5563);
  max-width: 560px;
  margin: 0 0 2.5rem;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1rem;
}

.section-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  padding-bottom: 1.25rem;
  margin-bottom: 2.5rem;
  border-bottom: 1px solid var(--color-border, #e5e7eb);
}

.section-head h2 {
  font-size: 1.5rem;
  letter-spacing: -0.02em;
  margin: 0;
  font-weight: 600;
}

.section-sub {
  font-size: 0.875rem;
  color: var(--color-muted, #6b7280);
  margin: 0;
}

.how {
  width: 100vw;
  margin-left: calc(50% - 50vw);
  padding: clamp(3rem, 6vw, 5rem) max(var(--space-4), calc((100vw - 1080px) / 2 + var(--space-4)));
  background: linear-gradient(120deg, #0b1f3a 0%, #123f6f 100%);
}

.how .section-head,
.how .step {
  border-color: rgb(255 255 255 / 0.2);
}

.how .section-head h2,
.how .step h3 {
  color: #ffffff;
}

.how .section-sub,
.how .step p {
  color: rgb(255 255 255 / 0.78);
}

.how .step-num {
  color: #93c5fd;
}

.steps {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: stretch;
}

.step {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1rem;
  padding: 1.5rem;
  border-bottom: none;
}

.step:first-child {
  padding-left: 0;
}

.step + .step {
  border-left: 1px solid rgb(255 255 255 / 0.2);
}

.step:last-child { border-bottom: none; }

.step-num {
  display: grid;
  place-items: center;
  width: 2.5rem;
  height: 2.5rem;
  padding: 0;
  border: 1px solid rgb(147 197 253 / 0.4);
  border-radius: 50%;
  background: rgb(255 255 255 / 0.06);
  font-family: ui-monospace, "SF Mono", Menlo, monospace;
  font-size: 0.8rem;
  color: #93c5fd;
}

.step h3 {
  font-size: 1.125rem;
  margin: 0 0 0.5rem;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.step p {
  margin: 0;
  color: var(--color-muted, #4b5563);
  line-height: 1.6;
  max-width: 560px;
}

.categories {
  padding: clamp(3rem, 6vw, 5rem) 0 2rem;
}

.cat-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0;
  border-top: 1px solid var(--color-border, #e5e7eb);
}

.cat {
  padding: 2rem 2rem 2rem 0;
  border-bottom: 1px solid var(--color-border, #e5e7eb);
}

.cat:nth-child(odd) {
  border-right: 1px solid var(--color-border, #e5e7eb);
  padding-right: 2rem;
}

.cat:nth-child(even) {
  padding-left: 2rem;
}

.cat h3 {
  font-size: 1.125rem;
  font-weight: 600;
  margin: 0 0 0.5rem;
  letter-spacing: -0.01em;
}

.cat-desc {
  color: var(--color-muted, #4b5563);
  line-height: 1.6;
  margin: 0 0 1rem;
  font-size: 0.9375rem;
}

.cat-tags {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.cat-tags li {
  font-size: 0.8125rem;
  color: var(--color-muted, #6b7280);
  padding: 0.2rem 0.65rem;
  border: 1px solid var(--color-border, #e5e7eb);
  border-radius: 999px;
  line-height: 1.4;
}

.note {
  margin: 0 0 4rem;
  padding: 1.5rem 1.75rem;
  border-left: 2px solid var(--color-accent, #4f46e5);
  background: var(--color-surface, #f9fafb);
  border-radius: 0 0.5rem 0.5rem 0;
}

.note p {
  margin: 0;
  font-size: 0.9375rem;
  line-height: 1.65;
  color: var(--color-muted, #374151);
}

.note a {
  color: var(--color-accent, #4f46e5);
  margin-left: 0.15rem;
  white-space: nowrap;
}

@media (max-width: 720px) {
  .hero {
    grid-template-columns: 1fr;
    gap: 1rem;
    min-height: auto;
    padding-top: clamp(3.25rem, 12vw, 5rem);
    padding-bottom: 2rem;
  }
  .hero-title { font-size: clamp(2.45rem, 10vw, 3.8rem); }
  .hero-art { min-height: 350px; margin: 0 -0.5rem; }
  .orbit-one { width: 285px; height: 285px; }
  .orbit-two { width: 340px; height: 340px; }
  .support-card { width: min(90%, 350px); }
  .mini-top { right: 0; top: 10%; }
  .mini-bottom { left: 0; bottom: 7%; }
  .section-head {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
  }
  .step {
    display: grid;
    grid-template-columns: 2.5rem 1fr;
    gap: 1rem;
    padding: 1.25rem 0;
    border-bottom: 1px solid rgb(255 255 255 / 0.2);
    border-left: none;
  }
  .step:first-child,
  .step + .step {
    padding-left: 0;
  }
  .step::before {
    left: 0;
    top: 1.25rem;
    bottom: 1.25rem;
    height: auto;
  }
  .cat-grid {
    grid-template-columns: 1fr;
  }
  .cat,
  .cat:nth-child(odd),
  .cat:nth-child(even) {
    padding: 1.5rem 0;
    border-right: none;
  }
}

@media (min-width: 721px) and (max-width: 940px) {
  .hero { grid-template-columns: minmax(0, 1fr) minmax(270px, 0.8fr); gap: 1rem; }
  .hero-title { font-size: clamp(2.5rem, 5vw, 3.5rem); }
  .hero-art { transform: scale(0.88); }
  .mini-top { right: -4%; }
}

/* ============================================================
   MOTION SYSTEM
   ============================================================ */

/* --- Shared easing tokens --- */
.landing {
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-out-quart: cubic-bezier(0.25, 1, 0.5, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
}

/* --- 1. HERO ENTRANCE: line-by-line mask reveal --- */
.hero-title .line {
  display: block;
  overflow: hidden;
}

.hero-title .line-inner {
  display: inline-block;
  transform: translateY(110%);
  animation: lineRise 1.5s var(--ease-out-expo) forwards;
}

.hero-title .line:nth-child(1) .line-inner { animation-delay: 0.1s; }
.hero-title .line:nth-child(2) .line-inner { animation-delay: 0.55s; }
.hero-title .line:nth-child(3) .line-inner { animation-delay: 1s; }

.hero-title .accent {
  color: var(--color-accent, #4f46e5);
  font-style: italic;
  font-weight: 600;
}

@keyframes lineRise {
  to { transform: translateY(0); }
}

/* Hero supporting elements fade up after the title */
.eyebrow,
.hero-lede,
.hero-actions,
.hero-proof {
  opacity: 0;
  transform: translateY(12px);
  animation: fadeUp 1.3s var(--ease-out-quart) forwards;
}

.eyebrow     { animation-delay: 0.8s; }
.hero-lede   { animation-delay: 1.85s; }
.hero-actions{ animation-delay: 2.15s; }
.hero-proof  { animation-delay: 2.45s; }

@keyframes fadeUp {
  to { opacity: 1; transform: translateY(0); }
}

/* --- 2. SCROLL REVEAL --- */
.reveal {
  opacity: 0;
  transform: translateY(24px);
  transition:
    opacity 1.2s var(--ease-out-quart),
    transform 1.2s var(--ease-out-quart);
  transition-delay: calc(var(--i, 0) * 0.14s);
}

.reveal.is-visible {
  opacity: 1;
  transform: translateY(0);
}

.reveal-text {
  opacity: 0;
  transform: translateY(14px);
  transition:
    opacity 1s var(--ease-out-quart),
    transform 1s var(--ease-out-quart);
  transition-delay: calc(var(--text-order, 0) * 140ms);
}

.reveal.is-visible .reveal-text {
  opacity: 1;
  transform: translateY(0);
}

/* --- 3. SECTION HEADS: underline draw-in --- */
.section-head {
  position: relative;
}

.section-head::after {
  content: '';
  position: absolute;
  left: 0;
  bottom: -1px;
  height: 1px;
  width: 100%;
  background: var(--color-accent, #4f46e5);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 1.6s var(--ease-out-expo) 0.2s;
}

.section-head.is-visible::after,
.reveal.is-visible .section-head::after {
  transform: scaleX(1);
}

/* --- 4. STEP NUMBERS: pop-in with spring --- */
.step-num {
  display: inline-block;
  opacity: 0;
  transform: scale(0.6);
  transition:
    opacity 0.8s var(--ease-out-quart),
    transform 0.9s var(--ease-spring);
  transition-delay: calc(0.35s + var(--i, 0) * 0.12s);
}

.step.is-visible .step-num {
  opacity: 1;
  transform: scale(1);
}

/* Step row hover: number nudges + accent bar grows */
.step {
  position: relative;
}

.step::before {
  content: '';
  position: absolute;
  left: -1rem;
  top: 1.75rem;
  bottom: 1.75rem;
  width: 2px;
  background: var(--color-accent, #4f46e5);
  transform: scaleY(0);
  transform-origin: top;
  transition: transform 0.7s var(--ease-out-quart);
}

.step:hover::before { transform: scaleY(1); }
.step:hover .step-num { transform: scale(1.15) rotate(-3deg); }

/* --- 5. CATEGORY TAGS: staggered micro-float on hover --- */
.cat-tags li {
  transition:
    color 0.55s ease,
    border-color 0.55s ease,
    transform 0.7s var(--ease-spring);
}

.cat:hover .cat-tags li:nth-child(1) { transform: translateY(-2px); transition-delay: 0s; }
.cat:hover .cat-tags li:nth-child(2) { transform: translateY(-2px); transition-delay: 0.08s; }
.cat:hover .cat-tags li:nth-child(3) { transform: translateY(-2px); transition-delay: 0.16s; }
.cat:hover .cat-tags li:nth-child(4) { transform: translateY(-2px); transition-delay: 0.24s; }

.cat:hover .cat-tags li {
  color: var(--color-accent, #4f46e5);
  border-color: var(--color-accent, #4f46e5);
}

/* Category heading underline sweep */
.cat h3 {
  display: inline-block;
  background-image: linear-gradient(var(--color-accent, #4f46e5), var(--color-accent, #4f46e5));
  background-size: 0% 1px;
  background-position: 0 100%;
  background-repeat: no-repeat;
  transition: background-size 0.8s var(--ease-out-expo);
  padding-bottom: 2px;
}

.cat:hover h3 { background-size: 100% 1px; }

/* --- 6. NOTE BANNER: accent bar grows on reveal --- */
.note {
  position: relative;
  overflow: hidden;
}

.note::before {
  content: '';
  position: absolute;
  left: 0; top: 0; bottom: 0;
  width: 2px;
  background: var(--color-accent, #4f46e5);
  transform: scaleY(0);
  transform-origin: top;
  transition: transform 1.2s var(--ease-out-expo) 0.3s;
}

.note.is-visible::before { transform: scaleY(1); }

.note a {
  position: relative;
  text-decoration: none;
}

.note a::after {
  content: '';
  position: absolute;
  left: 0; bottom: -2px;
  width: 100%; height: 1px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: right;
  transition: transform 0.65s var(--ease-out-expo);
}

.note a:hover::after {
  transform: scaleX(1);
  transform-origin: left;
}

/* --- 7. BUTTON MICROINTERACTIONS --- */
.btn {
  position: relative;
  transition:
    transform 0.5s var(--ease-spring),
    box-shadow 0.5s ease;
}

.btn:hover { transform: translateY(-1px); }
.btn:active { transform: translateY(0) scale(0.98); }

.btn-primary:hover {
  box-shadow: 0 8px 24px -8px color-mix(in srgb, var(--color-accent, #4f46e5) 50%, transparent);
}

.btn-ghost::after {
  content: '';
  position: absolute;
  left: 0; right: 0; bottom: -2px;
  height: 1px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: right;
  transition: transform 0.55s var(--ease-out-expo);
}

.btn-ghost:hover::after {
  transform: scaleX(1);
  transform-origin: left;
}

/* --- 8. REDUCED MOTION: use opacity-only reveals --- */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.001ms !important;
    animation-delay: 0ms !important;
    transition-duration: 0.001ms !important;
    transition-delay: 0ms !important;
  }
  .hero-title .line-inner,
  .eyebrow,
  .hero-lede,
  .hero-actions,
  .hero-proof,
  .step-num {
    opacity: 1 !important;
    transform: none !important;
  }
  .reveal,
  .reveal-text {
    opacity: 0 !important;
    transform: none !important;
    transition: opacity 0.2s ease-out !important;
    transition-delay: 0ms !important;
  }
  .reveal.is-visible,
  .reveal.is-visible .reveal-text {
    opacity: 1 !important;
    transform: none !important;
  }
}
</style>
