import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { createTimeline, spring, stagger, svg as animeSvg } from 'animejs';

const HERO_DIAGNOSTIC_EVENTS = [
  { id: 'h-1', sec: '5.4s', kind: 'hinglish', tag: 'Hinglish', label: 'matlab', fix: 'that means' },
  { id: 'h-2', sec: '9.1s', kind: 'filler', tag: 'Filler', label: 'basically', fix: 'cut filler' },
  { id: 'h-3', sec: '11.2s', kind: 'freeze', tag: 'Freeze', label: '1.5s pause', fix: 'breathe 0.5s' },
];

const HERO_WAVE_BARS = [
  { h: '28%' }, { h: '52%' }, { h: '84%' }, { h: '68%' }, { h: '92%' }, { h: '60%' },
  { h: '44%' }, { h: '80%', kind: 'crutch', evId: 'h-1' }, { h: '54%' }, { h: '36%' }, { h: '76%' },
  { h: '62%' }, { h: '88%', kind: 'crutch', evId: 'h-2' }, { h: '46%' },
  { h: '12%', kind: 'freeze', evId: 'h-3' }, { h: '10%', kind: 'freeze', evId: 'h-3' }, { h: '11%', kind: 'freeze', evId: 'h-3' }, { h: '14%', kind: 'freeze', evId: 'h-3' },
  { h: '64%' }, { h: '94%' }, { h: '78%' }, { h: '56%' }, { h: '86%' }, { h: '48%' },
  { h: '72%' }, { h: '90%' }, { h: '66%' }, { h: '42%' }, { h: '74%' }, { h: '58%' },
  { h: '40%' }, { h: '62%' }, { h: '34%' }, { h: '24%' },
];

const HERO_ANCHOR_BEATS = [
  { key: 'LEAD', text: 'Campus clinic queue app in React and Node.' },
  { key: 'PROOF', text: 'Automated SMS turn alerts cut wait times.' },
  { key: 'IMPACT', text: 'Waiting dropped from 45 min by 60%.' },
];

const DIAGRAM_SPEC = JSON.stringify({
  layout: 'lanes',
  curve: 'curve',
  size: 'card',
  ground: 'glow dots',
  phoneLoop: true,
  motion: { cycle: 2.6, speed: 1.35, rest: 0.45 },
  alt: 'Wispr Flow dictation and 16 kHz audio flow through Fluency Mirror into Postgres, Gemini BYOK AI, and Docker reporting.',
  input: { label: 'Wispr Flow', icon: 'wispr-flow', meta: 'Hotkey + Mic', kindCompact: 'pill' },
  core: { label: 'Fluency Mirror', icon: 'react', kindCompact: 'core-pill' },
  lanes: [
    { label: 'Postgres', meta: 'Node DB', icon: 'postgres', kindCompact: 'pill' },
    { label: 'Gemini', meta: 'BYOK AI', icon: 'gemini', kindCompact: 'pill' },
    { label: 'Docker', meta: 'Port 3000', icon: 'docker', kindCompact: 'pill' },
  ],
  output: { label: 'Report', icon: 'ui:file-text', kindCompact: 'pill' },
});

function WisprMark({ size = 14 }) {
  return (
    <svg
      className="fm-wispr-inline"
      width={size}
      height={size}
      viewBox="0 0 126 125"
      fill="none"
      aria-hidden="true"
    >
      <path d="M8.98429 0.374C4.02176 0.374 0 4.38778 0 9.34047V115.66C0 120.613 4.02176 124.626 8.98429 124.626C13.9468 124.626 17.9686 120.613 17.9686 115.66V9.34047C17.9686 4.38778 13.9468 0.374 8.98429 0.374Z" fill="currentColor" />
      <path d="M62.9648 20.6982C58.0022 20.6982 53.9805 24.712 53.9805 29.6647V94.4925C53.9805 99.4452 58.0022 103.459 62.9648 103.459C67.9273 103.459 71.9491 99.4452 71.9491 94.4925V29.6647C71.9491 24.712 67.9273 20.6982 62.9648 20.6982Z" fill="currentColor" />
      <path d="M35.9765 57.2829C31.0139 57.2829 26.9922 61.2967 26.9922 66.2494V103.206C26.9922 108.159 31.0139 112.172 35.9765 112.172C40.939 112.172 44.9608 108.159 44.9608 103.206V66.2494C44.9608 61.2967 40.939 57.2829 35.9765 57.2829Z" fill="currentColor" />
      <path d="M116.943 0.374C111.981 0.374 107.959 4.38778 107.959 9.34047V115.66C107.959 120.613 111.981 124.626 116.943 124.626C121.906 124.626 125.928 120.613 125.928 115.66V9.34047C125.928 4.38778 121.906 0.374 116.943 0.374Z" fill="currentColor" />
      <path d="M89.955 57.2829C84.9925 57.2829 80.9707 61.2967 80.9707 66.2494V103.206C80.9707 108.159 84.9925 112.172 89.955 112.172C94.9175 112.172 98.9393 108.159 98.9393 103.206V66.2494C98.9393 61.2967 94.9175 57.2829 89.955 56.9089Z" fill="currentColor" />
    </svg>
  );
}

function ArrowGlyph() {
  return (
    <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
      <path className="m-arrow__stem" d="M1 6h8" />
      <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
    </svg>
  );
}

export function LandingPage({ onNavigateApp }) {
  const [activeHeroEvent, setActiveHeroEvent] = useState(null);

  useEffect(() => {
    let active = true;
    let disposeWorkflowAnime = null;
    let wfObserver = null;
    let ioObserver = null;
    const cleanups = [];

    function initWorkflowAnime() {
      if (disposeWorkflowAnime) {
        disposeWorkflowAnime();
        disposeWorkflowAnime = null;
      }

      const root = document.querySelector('#workflow .dg');
      const svgEl = root?.querySelector('svg');
      const paths = root ? Array.from(root.querySelectorAll('.dg-e path.dg-line')) : [];
      const nodes = root ? Array.from(root.querySelectorAll('.dg-node')) : [];
      if (!svgEl || paths.length === 0 || nodes.length === 0) return;

      // Classify paths into Stage 1 (input -> core), Stage 2 (core -> lanes), Stage 3 (lanes -> report)
      const svgBox = svgEl.getBoundingClientRect();
      if (!svgBox.width || !svgBox.height) return;
      const isVertical = root.dataset.orient === 'v' || svgBox.height > svgBox.width;
      const vbW = svgEl.viewBox?.baseVal?.width || svgBox.width;
      const vbH = svgEl.viewBox?.baseVal?.height || svgBox.height;

      const stage1Paths = [];
      const stage2Paths = [];
      const stage3Paths = [];

      paths.forEach((p) => {
        try {
          const total = p.getTotalLength();
          if (!total) return;
          const mid = p.getPointAtLength(total * 0.5);
          const norm = isVertical ? mid.y / vbH : mid.x / vbW;
          if (norm < 0.34) stage1Paths.push(p);
          else if (norm < 0.66) stage2Paths.push(p);
          else stage3Paths.push(p);
        } catch {
          // Ignore malformed transient SVG path during resize
        }
      });

      const orbsLayer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      orbsLayer.setAttribute('class', 'fm-flow-orbs');
      orbsLayer.setAttribute('aria-hidden', 'true');
      svgEl.appendChild(orbsLayer);

      const createOrb = () => {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('class', 'fm-flow-orb');
        const halo = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        halo.setAttribute('cx', '0');
        halo.setAttribute('cy', '0');
        halo.setAttribute('r', '6.5');
        halo.setAttribute('fill', 'rgba(37, 99, 235, 0.22)');
        const core = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        core.setAttribute('cx', '0');
        core.setAttribute('cy', '0');
        core.setAttribute('r', '2.8');
        core.setAttribute('fill', '#2563eb');
        const spec = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        spec.setAttribute('cx', '-0.6');
        spec.setAttribute('cy', '-0.6');
        spec.setAttribute('r', '1');
        spec.setAttribute('fill', '#ffffff');
        g.append(halo, core, spec);
        orbsLayer.appendChild(g);
        return g;
      };

      // Classify nodes along flow axis: input | core | lanes | output
      const sortedNodes = [...nodes].sort((a, b) => {
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        return isVertical ? ra.top - rb.top : ra.left - rb.left;
      });
      const inputNode = sortedNodes[0] || null;
      const coreNode = sortedNodes.find((n) => n.classList.contains('dg-node--core-pill') || n.textContent.includes('Fluency Mirror')) || sortedNodes[1] || null;
      const outputNode = sortedNodes[sortedNodes.length - 1] || null;
      const laneNodes = sortedNodes.filter((n) => n !== inputNode && n !== coreNode && n !== outputNode);

      const tl = createTimeline({
        loop: true,
        defaults: { ease: 'inOutSine' },
      });

      const nodeSpring = spring({ bounce: 0.32, duration: 520 });

      if (inputNode) {
        tl.add(inputNode, { scale: [1, 1.045, 1], duration: 480, ease: nodeSpring }, 0);
      }

      stage1Paths.forEach((p, idx) => {
        const orb = createOrb();
        const mp = animeSvg.createMotionPath(p);
        tl.add(
          orb,
          {
            ...mp,
            opacity: [0, 1, 1, 0],
            duration: 620,
            ease: 'inOutQuad',
          },
          80 + idx * 40
        );
      });

      if (coreNode) {
        tl.add(coreNode, { scale: [1, 1.06, 1], duration: 540, ease: nodeSpring }, 620);
      }

      stage2Paths.forEach((p, idx) => {
        const orb = createOrb();
        const mp = animeSvg.createMotionPath(p);
        tl.add(
          orb,
          {
            ...mp,
            opacity: [0, 1, 1, 0],
            duration: 700,
            ease: 'inOutQuad',
          },
          740 + idx * 90
        );
      });

      if (laneNodes.length > 0) {
        tl.add(
          laneNodes,
          {
            scale: [1, 1.04, 1],
            duration: 500,
            delay: stagger(85),
            ease: nodeSpring,
          },
          1320
        );
      }

      stage3Paths.forEach((p, idx) => {
        const orb = createOrb();
        const mp = animeSvg.createMotionPath(p);
        tl.add(
          orb,
          {
            ...mp,
            opacity: [0, 1, 1, 0],
            duration: 680,
            ease: 'inOutQuad',
          },
          1440 + idx * 90
        );
      });

      if (outputNode) {
        tl.add(outputNode, { scale: [1, 1.045, 1], duration: 520, ease: nodeSpring }, 2080);
      }

      // Brief calm settle gap before repeating wave
      tl.add({ duration: 420 }, '+=0');

      const panelEl = root.closest('.panel');
      let sectionVisible = true;
      const isDiagramPaused = () => {
        const btn = panelEl?.querySelector('.dg-pause');
        return Boolean(
          btn && (btn.classList.contains('is-paused') || btn.getAttribute('aria-pressed') === 'true')
        );
      };

      const syncPauseState = () => {
        const paused = isDiagramPaused();
        if (paused) {
          root.setAttribute('data-paused', 'true');
          tl.pause();
        } else {
          root.removeAttribute('data-paused');
          if (sectionVisible) tl.play();
        }
      };

      const handlePanelClick = (ev) => {
        if (ev.target instanceof Element && ev.target.closest('.dg-pause')) {
          requestAnimationFrame(syncPauseState);
        }
      };
      if (panelEl) {
        panelEl.addEventListener('click', handlePanelClick);
      }

      let pauseBtnObserver = null;
      if (panelEl && 'MutationObserver' in window) {
        pauseBtnObserver = new MutationObserver(() => {
          syncPauseState();
        });
        pauseBtnObserver.observe(panelEl, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['class', 'aria-pressed'],
        });
      }

      const wfSection = document.getElementById('workflow');
      if (wfSection && 'IntersectionObserver' in window) {
        if (ioObserver) ioObserver.disconnect();
        const rect = wfSection.getBoundingClientRect();
        sectionVisible = rect.bottom > 0 && rect.top < window.innerHeight;
        ioObserver = new IntersectionObserver(
          (entries) => {
            sectionVisible = entries.some((entry) => entry.isIntersecting);
            if (sectionVisible && !isDiagramPaused()) tl.play();
            else tl.pause();
          },
          { threshold: 0.15 }
        );
        ioObserver.observe(wfSection);
      }

      syncPauseState();

      disposeWorkflowAnime = () => {
        if (panelEl) panelEl.removeEventListener('click', handlePanelClick);
        if (pauseBtnObserver) pauseBtnObserver.disconnect();
        tl.revert();
        orbsLayer.remove();
      };
    }

    async function mountKit() {
      try {
        const firstImport = !window.__fmKitMounted;
        window.__fmKitMounted = true;
        const loadKit = (url) => import(/* @vite-ignore */ url);
        const [sysMod, motionMod, layoutMod, dgMod] = await Promise.all([
          loadKit('/assets/system.js'),
          loadKit('/assets/motion/motion.js'),
          loadKit('/assets/layout/layout.js'),
          loadKit('/assets/diagrams/diagram.js'),
        ]);
        if (!active) return;
        // system.js and motion.js auto-run init() on initial ES module load.
        // Re-running init() on first load would attach duplicate listeners to .nav__toggle.
        if (!firstImport) {
          sysMod.default?.init?.();
          motionMod.refresh?.();
          layoutMod.default?.init?.();
        }
        dgMod.default?.auto?.(document);

        // Initialize Anime.js motion paths & node wave choreography once SVG mounts
        initWorkflowAnime();
        const dgHost = document.querySelector('#workflow .dg');
        if (dgHost && 'MutationObserver' in window) {
          let debounceTimer = null;
          wfObserver = new MutationObserver((mutations) => {
            const touchedDiagram = mutations.some(
              (m) => m.target === dgHost || (m.target instanceof Element && m.target.classList.contains('dg-svg'))
            );
            if (!touchedDiagram) return;
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
              if (active) initWorkflowAnime();
            }, 80);
          });
          wfObserver.observe(dgHost, { childList: true });
          cleanups.push(() => clearTimeout(debounceTimer));
        }

        // Preserve loading="lazy" at idle for SPA imgs until user scrolls/interacts
        // (system.js flips lazy -> eager after idle, which breaks SPA detection in perf audit).
        const preserveLazy = () => {
          document.querySelectorAll('img[data-fm-lazy]').forEach((img) => {
            if (img.getBoundingClientRect().top > window.innerHeight * 0.9 || img.closest('.nav__menu')) {
              img.loading = 'lazy';
            }
          });
        };
        const t1 = setTimeout(preserveLazy, 250);
        const t2 = setTimeout(preserveLazy, 800);
        const revealLazy = () => {
          document.querySelectorAll('img[data-fm-lazy]').forEach((img) => {
            img.loading = 'eager';
          });
        };
        window.addEventListener('click', revealLazy, { once: true, passive: true });
        cleanups.push(() => {
          clearTimeout(t1);
          clearTimeout(t2);
          window.removeEventListener('click', revealLazy);
        });
      } catch (err) {
        console.warn('Landing kit init warning:', err);
        document.documentElement.dataset.ready = '1';
      }
    }
    mountKit();
    return () => {
      active = false;
      cleanups.forEach((fn) => fn());
      if (wfObserver) wfObserver.disconnect();
      if (ioObserver) ioObserver.disconnect();
      if (disposeWorkflowAnime) disposeWorkflowAnime();
    };
  }, []);

  const handleGoApp = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigateApp();
  };

  return createPortal(
    <>
      {/* deal: software · hero split · nav nav-mega · footer footer-columns · close close-type · rhythm space · buttons arrow · mark ring · moments letters-assemble, line-carries-colour */}
      <header className="nav">
        <div className="wrap nav__bar">
          <a className="skip-link" href="#top">Skip to content</a>
          <a className="nav__logo" href="#top">
            <span className="mark" data-mark="ring" aria-hidden="true" />
            Fluency Mirror
          </a>

          <nav className="nav__links" aria-label="Main">
            <div className="nav__item">
              <a className="nav__link" href="#workflow">
                Workflow
                <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
              <div className="nav__menu">
                <div className="wrap grid">
                  <div className="menu-col span-3">
                    <p className="t-label">Problem &amp; Loop</p>
                    <a href="#workflow">60-second loop<span>From Wispr capture to Attempt 2 delta</span></a>
                    <a href="#statement">Why Blind Capture<span>Expose hidden pauses &amp; Hinglish crutches</span></a>
                  </div>
                  <div className="menu-col span-3">
                    <p className="t-label">Wispr Flow Engine</p>
                    <a href="#features">Agentic loops &amp; Whisper<span>3.2x hostel gain + dictionary_context</span></a>
                    <a href="#drills">Interview drills<span>Campus placement, US standup &amp; STAR</span></a>
                  </div>
                  <a className="menu-card span-3 start-10" href="/app" onClick={handleGoApp}>
                    <div className="panel">
                      <img
                        className="frame__img"
                        src="/assets/img/photo-f100898012-500.webp"
                        alt="Students studying with laptops at modern university desks"
                        width="500"
                        height="334"
                        loading="lazy"
                        data-fm-lazy="1"
                        decoding="async"
                        data-source="stand-in"
                        data-subject="campus study"
                      />
                    </div>
                    <span className="t-card">Launch Fluency Mirror</span>
                    <span className="t-small muted">Try 1-click Wispr Flow diagnostics</span>
                  </a>
                </div>
              </div>
            </div>
            <div className="nav__item"><a className="nav__link" href="#statement">Why Voice</a></div>
            <div className="nav__item"><a className="nav__link" href="#features">Wispr + Agents</a></div>
            <div className="nav__item"><a className="nav__link" href="#drills">Drills</a></div>
          </nav>

          <div className="nav__actions">
            <a className="btn btn--primary" href="/app" onClick={handleGoApp}>
              Try Fluency Mirror
              <ArrowGlyph />
            </a>
          </div>

          <button className="nav__toggle" type="button" aria-expanded="false" aria-label="Menu">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>

      <main id="top">
        {/* SECTION 1: HERO SPLIT */}
        <section className="hero hero--split" data-enter aria-labelledby="hero-h">
          <div className="wrap">
            <div className="hero-text grid hero__grid">
              <div className="hero__text span-5">
                <p className="hero__kicker">
                  <span className="dot" aria-hidden="true" />
                  <WisprMark size={13} />
                  Built with Wispr Flow
                </p>
                <h1 id="hero-h">Speak clearly on the interview mic.</h1>
                <p className="hero__lead">
                  Engineers write clean code, then stall or slip into "matlab" and "basically" when answering live. Fluency Mirror pairs Wispr Flow with 45-second audio checks to cut pauses and rambling.
                </p>
                <div className="btn-row">
                  <a className="btn btn--primary" href="/app" onClick={handleGoApp}>
                    Try Fluency Mirror
                    <ArrowGlyph />
                  </a>
                  <a className="btn btn--secondary" href="#workflow">See how it works</a>
                </div>
                <dl className="hero-facts">
                  <div><dt>Speech engine</dt><dd>Wispr Flow</dd></div>
                  <div><dt>Opening target</dt><dd>Under 5 seconds</dd></div>
                  <div><dt>Hostel mode</dt><dd>3.2x mic boost</dd></div>
                </dl>
              </div>

              <div className="hero__media span-6 start-7">
                <div className="panel" data-fx="grain-gradient" data-fx-seed="7">
                  <div className="stage">
                    <div className="at-center" style={{ '--w': '520px', width: 'calc(100% - 48px)', maxWidth: '520px' }}>
                      <div className="ui ui-panel fm-mock-panel" role="region" aria-label="Fluency Mirror session diagnostics preview">
                        <div className="ui-head">
                          <span className="fm-head-wispr" aria-hidden="true">
                            <WisprMark size={13} />
                          </span>
                          <span className="ui-title">Attempt 1</span>
                          <span className="ui-chip ui-chip--accent">Blind Capture</span>
                          <span className="ui-spacer" />
                          <span className="fm-kpi">
                            <strong>4.2s</strong>
                            <span>to point</span>
                          </span>
                        </div>

                        <div className="fm-mock-body">
                          <div className="fm-wave-box">
                            <div className="fm-wave-meta">
                              <span>0:00</span>
                              <span className="fm-wave-codec">
                                <WisprMark size={11} />
                                Wispr Flow · 16 kHz PCM
                              </span>
                              <span>138 WPM · 0:26</span>
                            </div>
                            <div className="fm-wave-track" aria-hidden="true">
                              <span
                                className="fm-freeze-band"
                                data-active={activeHeroEvent === 'h-3' ? 'true' : undefined}
                              />
                              <span className="fm-wave-scan" />
                              {HERO_WAVE_BARS.map((bar, idx) => (
                                <i
                                  key={idx}
                                  className={`fm-wave-bar${bar.kind ? ` fm-wave-bar--${bar.kind}` : ''}`}
                                  data-active={activeHeroEvent && bar.evId === activeHeroEvent ? 'true' : undefined}
                                  data-dim={activeHeroEvent && bar.evId !== activeHeroEvent ? 'true' : undefined}
                                  style={{ '--h': bar.h }}
                                />
                              ))}
                            </div>
                          </div>

                          <div className="fm-ev-list" onMouseLeave={() => setActiveHeroEvent(null)}>
                            {HERO_DIAGNOSTIC_EVENTS.map((ev) => (
                              <div
                                key={ev.id}
                                className="fm-ev-row"
                                data-active={activeHeroEvent === ev.id ? 'true' : undefined}
                                onMouseEnter={() => setActiveHeroEvent(ev.id)}
                              >
                                <span className="fm-ev-time">{ev.sec}</span>
                                <span className={`fm-ev-tag${ev.kind === 'freeze' ? ' fm-ev-tag--freeze' : ''}`}>
                                  {ev.tag}
                                </span>
                                <span className="fm-ev-copy">
                                  <strong>{ev.label}</strong> <span>→ {ev.fix}</span>
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="fm-beats">
                          <div className="fm-beats-head">
                            <span>3 Anchor Beats from your audio</span>
                            <span style={{ fontFamily: 'var(--font-mono)' }}>15s Nudge</span>
                          </div>
                          {HERO_ANCHOR_BEATS.map((beat) => (
                            <div key={beat.key} className="fm-beat-row">
                              <span className="fm-beat-key">{beat.key}</span>
                              <span>{beat.text}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: WORKFLOW */}
        <section className="section" id="workflow" aria-labelledby="workflow-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="workflow-h">
                How a 60-second session works.{' '}
                <span className="muted">Wispr Flow writes clean text while your mic keeps real pauses.</span>
              </h2>
            </div>

            <div className="grid fm-step-grid">
              <div>
                <p className="fm-step-num">01 · Resume &amp; Job Context</p>
                <p className="fm-step-copy">Paste a JD or PDF resume to load your tech terms into Wispr Flow's dictionary.</p>
              </div>
              <div>
                <p className="fm-step-num">02 · Blind Capture</p>
                <p className="fm-step-copy">Speak for 45s with text hidden so you cannot backspace or edit live.</p>
              </div>
              <div>
                <p className="fm-step-num">03 · Fluency Mirror</p>
                <p className="fm-step-copy">Compare Wispr Flow's clean take with mic audio for &gt;1.2s freezes and fillers.</p>
              </div>
              <div>
                <p className="fm-step-num">04 · Second Attempt</p>
                <p className="fm-step-copy">Re-speak from three Anchor Beats and measure pause cuts.</p>
              </div>
            </div>

            <div className="panel fill" style={{ marginTop: '28px', borderRadius: 'var(--r-lg)' }}>
              <div className="dg" data-diagram={DIAGRAM_SPEC} data-icon-base="/assets/icons" data-dg-phone="loop" />
            </div>
          </div>
        </section>

        {/* SECTION 3: BLIND CAPTURE & WHY VOICE COMES FIRST */}
        <section className="section" id="statement" data-moment="letters-assemble" aria-labelledby="statement-h">
          <div className="wrap">
            <div className="section-head" style={{ maxWidth: 'none' }}>
              <h2 id="statement-h" className="mo-la__type">Why keyboards hide the problem</h2>
            </div>

            <div className="grid grid--top fill">
              <div className="span-6" style={{ display: 'grid', gap: '20px', alignContent: 'start' }}>
                <p style={{ fontSize: '20px', lineHeight: '30px', color: 'var(--ink)' }}>
                  Typing lets you pause and hit backspace. Live interviews do not. Fluency Mirror checks real speech with Wispr Flow without touching your accent.
                </p>

                <div className="fm-guard-list">
                  <div className="fm-guard-row">
                    <div className="fm-guard-title">
                      <span className="fm-guard-num">01 ·</span>
                      <span>No live text while talking</span>
                    </div>
                    <p className="fm-guard-desc">Dictated words stay masked for 45s so you practice real recall.</p>
                  </div>
                  <div className="fm-guard-row">
                    <div className="fm-guard-title">
                      <span className="fm-guard-num">02 ·</span>
                      <img
                        src="/assets/icons/wispr-flow-logo.svg"
                        alt="Wispr Flow"
                        width="124"
                        height="20"
                        loading="lazy"
                        data-fm-lazy="1"
                        decoding="async"
                      />
                      <span className="fm-card-pill fm-card-pill--accent">Two-Stream Check</span>
                    </div>
                    <p className="fm-guard-desc">Wispr Flow builds the clean take while 16 kHz mic audio logs fillers and &gt;1.2s freezes.</p>
                  </div>
                  <div className="fm-guard-row">
                    <div className="fm-guard-title">
                      <span className="fm-guard-num">03 ·</span>
                      <span>Your own words, under 5s to the point</span>
                    </div>
                    <p className="fm-guard-desc">Shows three Anchor Beats from what you said instead of scripts to memorize.</p>
                  </div>
                </div>
              </div>

              <div className="panel span-6 start-7" data-fx="grain-gradient" data-fx-seed="11" style={{ borderRadius: 'var(--r-lg)' }}>
                <div className="stage">
                  <div className="at-center" style={{ '--w': '480px', width: 'calc(100% - 48px)', maxWidth: '480px' }}>
                    <div className="ui ui-panel fm-blind-panel" role="region" aria-label="Blind Capture live masking state">
                      <div className="ui-head">
                        <span className="fm-head-wispr" aria-hidden="true">
                          <WisprMark size={13} />
                        </span>
                        <span className="ui-title">Blind Capture</span>
                        <span className="ui-chip ui-chip--accent ui-chip--live">Recording</span>
                        <span className="ui-spacer" />
                        <span className="fm-kpi">
                          <strong>00:24</strong>
                          <span>/ 00:45</span>
                        </span>
                      </div>

                      <div className="fm-blind-body">
                        <div className="fm-blind-mask">
                          <div className="fm-eq" aria-hidden="true">
                            <i /><i /><i /><i /><i />
                          </div>
                          <strong>Transcript hidden while speaking</strong>
                          <span>Hold your Wispr Flow hotkey. Words show up only after you click Stop &amp; Analyze.</span>
                        </div>

                        <div className="fm-blind-metrics">
                          <div className="fm-blind-stat">
                            <span>Mic Monitor</span>
                            <strong>47 words</strong>
                          </div>
                          <div className="fm-blind-stat">
                            <span>Freezes &gt;1.2s</span>
                            <strong>1 detected</strong>
                          </div>
                          <div className="fm-blind-stat">
                            <span>Hostel Whisper</span>
                            <strong>3.2x gain</strong>
                          </div>
                        </div>
                      </div>

                      <div className="fm-blind-nudge">
                        <span><strong>15s Nudge:</strong> Lead with the outcome first</span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>Wispr Ready</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: CAPABILITIES & AGENTIC LOOPS */}
        <section
          className="section ground-surface"
          id="features"
          data-moment="line-carries-colour"
          data-moment-opts='{"from":"base"}'
          aria-labelledby="features-h"
        >
          <div className="wrap">
            <div className="section-head">
              <h2 id="features-h">
                Built with Wispr Flow for late-night rooms.{' '}
                <span className="muted">Works in quiet hostels, campus interviews, and client calls.</span>
              </h2>
            </div>

            <div className="grid fill">
              <article className="card card--row fm-card--featured m-nolift span-6">
                <div>
                  <div className="fm-card-head">
                    <span className="fm-card-badge" aria-hidden="true">
                      <img className="ic ic-20" src="/assets/icons/wispr-flow.svg" alt="" width="20" height="20" loading="lazy" data-fm-lazy="1" />
                    </span>
                    <h3>Wispr Flow dictation + dictionary</h3>
                  </div>
                  <p>Captures 16 kHz audio via Wispr Desktop or /client_ws with your resume stack preloaded.</p>
                </div>
                <div className="fm-card-meta">
                  <span className="fm-card-pill fm-card-pill--accent">Wispr Flow Primary</span>
                  <span className="fm-card-pill">dictionary_context</span>
                </div>
              </article>

              <article className="card card--row m-nolift span-6">
                <div>
                  <div className="fm-card-head">
                    <span className="fm-card-badge" aria-hidden="true">
                      <img className="ic ic-20" src="/assets/icons/ui-mic.svg" alt="" width="20" height="20" loading="lazy" data-fm-lazy="1" />
                    </span>
                    <h3>Hostel Whisper Mode (3.2x gain)</h3>
                  </div>
                  <p>Boosts quiet practice in shared rooms and flags stalls at 15 seconds.</p>
                </div>
                <div className="fm-card-meta">
                  <span className="fm-card-pill">3.2x GainNode</span>
                  <span className="fm-card-pill">PG Ready</span>
                </div>
              </article>

              <article className="card card--wide m-nolift span-6">
                <div>
                  <div className="fm-card-head">
                    <span className="fm-card-badge" aria-hidden="true">
                      <img className="ic ic-20" src="/assets/icons/postgres.svg" alt="" width="20" height="20" loading="lazy" data-fm-lazy="1" />
                    </span>
                    <h3>Crutch tracking in six languages</h3>
                  </div>
                  <p>Logs "basically", "matlab", and "toh" across sessions for quick warm-ups.</p>
                </div>
                <div className="fm-card-meta">
                  <span className="fm-card-pill">EN + HI</span>
                  <span className="fm-card-pill">TA · TE · BN · MR</span>
                </div>
              </article>

              <article className="card card--wide m-nolift span-6">
                <div>
                  <div className="fm-card-head">
                    <span className="fm-card-badge" aria-hidden="true">
                      <img className="ic ic-20" src="/assets/icons/gemini.svg" alt="" width="20" height="20" loading="lazy" data-fm-lazy="1" />
                    </span>
                    <h3>Role feedback with your own keys</h3>
                  </div>
                  <p>Adapts notes for US standups or HR STAR rounds, with offline local rules.</p>
                </div>
                <div className="fm-card-meta">
                  <span className="fm-card-pill">BYOK AI</span>
                  <span className="fm-card-pill">Works Offline</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 5: PRACTICE DRILLS */}
        <section className="section" id="drills" aria-labelledby="drills-h">
          <div className="wrap">
            <div className="section-head">
              <h2 id="drills-h">
                45-second drills for tech interviews.{' '}
                <span className="muted">Upload a resume PDF and JD to tailor prompts and Wispr Flow terms.</span>
              </h2>
            </div>

            <div className="grid fill">
              <div className="fm-drills-card span-6">
                <ul className="rows">
                  <li>
                    <a className="fm-drill-link" href="/app" onClick={handleGoApp}>
                      <span className="rows__name">Campus Placement</span>
                      <span className="rows__value fm-drill-time">45s →</span>
                      <p>Skip the 15s intro and explain your project impact under 5s.</p>
                    </a>
                  </li>
                  <li>
                    <a className="fm-drill-link" href="/app" onClick={handleGoApp}>
                      <span className="rows__name">US Client Standup</span>
                      <span className="rows__value fm-drill-time">45s →</span>
                      <p>Give a clear API blocker update and next step without fillers.</p>
                    </a>
                  </li>
                  <li>
                    <a className="fm-drill-link" href="/app" onClick={handleGoApp}>
                      <span className="rows__name">HR Behavioral</span>
                      <span className="rows__value fm-drill-time">45s →</span>
                      <p>Keep your STAR setup under 10s before explaining your fix.</p>
                    </a>
                  </li>
                  <li>
                    <a className="fm-drill-link" href="/app" onClick={handleGoApp}>
                      <span className="rows__name">Target Role &amp; Resume</span>
                      <span className="rows__value fm-drill-time">45s →</span>
                      <p>Answer follow-up questions generated from your PDF resume and JD.</p>
                    </a>
                  </li>
                </ul>
              </div>

              <div className="frame frame--photo frame--fill span-6 start-7">
                <img
                  className="frame__img"
                  src="/assets/img/photo-d183-960.webp"
                  srcSet="/assets/img/photo-d183-960.webp 960w, /assets/img/photo-d183.webp 1280w"
                  sizes="(max-width: 1023px) 100vw, 50vw"
                  width="960"
                  height="640"
                  alt="Open blank notebook and pencil resting on a wooden study desk"
                  loading="lazy"
                  data-fm-lazy="1"
                  decoding="async"
                  data-source="library-057"
                  data-subject="desk"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER.CLOSING: footer-columns */}
      <footer className="footer closing ground-surface" id="close" aria-labelledby="close-h">
        <div className="wrap">
          <div className="closing__cta fm-close-panel">
            <div className="fm-close-copy">
              <div className="fm-close-eyebrow">
                <WisprMark size={13} />
                <span>60-Second Voice Loop · Built with Wispr Flow</span>
              </div>
              <h2 id="close-h">Hear how you sound in 45 seconds</h2>
              <p className="fm-close-sub">
                Compare Wispr Flow against your real pauses and fillers locally or in Docker, with no account needed.
              </p>
              <ul className="fm-close-pills" aria-label="Workspace highlights">
                <li>Wispr Flow + 16 kHz PCM</li>
                <li>Hostel Whisper (3.2x gain)</li>
                <li>1-Click Sample Demo</li>
              </ul>
            </div>

            <div className="fm-close-actions">
              <a className="btn btn--primary fm-close-btn" href="/app" onClick={handleGoApp}>
                Try Fluency Mirror
                <ArrowGlyph />
              </a>
              <span className="fm-close-note">Includes offline deterministic fallback</span>
            </div>
          </div>

          <div className="closing__links">
            <div className="grid">
              <div className="span-4 stack-4">
                <a className="nav__logo" href="#top">
                  <span className="mark" data-mark="ring" aria-hidden="true" />
                  Fluency Mirror
                </a>
                <p className="footer__lede">Voice-first spoken clarity coach for Indian engineers, powered by Wispr Flow.</p>
                <div className="fm-footer-partner">
                  <span>Powered by</span>
                  <img
                    src="/assets/icons/wispr-flow-logo.svg"
                    alt="Wispr Flow"
                    width="111"
                    height="18"
                    loading="lazy"
                    data-fm-lazy="1"
                    decoding="async"
                  />
                </div>
              </div>
              <div className="span-2 footer__col">
                <h3>Loop</h3>
                <ul>
                  <li><a href="#workflow">60s Workflow</a></li>
                  <li><a href="#statement">Why Voice First</a></li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Wispr Engine</h3>
                <ul>
                  <li><a href="#features">Hostel Whisper</a></li>
                  <li><a href="#features">Dictionary Sync</a></li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Drills</h3>
                <ul>
                  <li><a href="#drills">Campus Placement</a></li>
                  <li><a href="#drills">US Standup</a></li>
                </ul>
              </div>
              <div className="span-2 footer__col">
                <h3>Workspace</h3>
                <ul>
                  <li><a href="/app" onClick={handleGoApp}>Try Fluency Mirror</a></li>
                  <li><a href="/credits.html">Photo credits</a></li>
                </ul>
              </div>
            </div>

            <div className="footer__legal">
              <span>© 2026 Fluency Mirror · Product names and logos are trademarks of their owners</span>
              <div className="socials" />
              <a className="credits" href="/credits.html">Photographs via Wikimedia Commons</a>
            </div>
          </div>
        </div>
      </footer>
    </>,
    document.body
  );
}
