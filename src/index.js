/* GALZURA INTELLIGENCE — orchestrator.
   Single global Three.js canvas (Active Theory pattern).
   Lenis ↔ GSAP scroll sync. DOM is overlay UI, GPU does the visual work. */
import WebGLApp from './utils/WebGLApp'
import HeroBg from './scene/HeroBg'
import Helix from './scene/Helix'
import { initSmoothScroll } from './dom/SmoothScroll'
import { initCursor } from './dom/Cursor'
import { initReveals } from './dom/Reveal'
import { initI18n } from './dom/I18n'
import { initClocks } from './dom/Clocks'
import { initGrain } from './dom/Grain'

window.__GZ__ = { errors: [] }
window.addEventListener('error', (e) => window.__GZ__.errors.push(e.message))

async function boot() {
  // 1. DOM-only modules (instant, no WebGL dependency)
  initI18n()
  initClocks()
  initGrain()

  // 2. Smooth scroll + reveals + cursor
  initSmoothScroll()
  initReveals()
  initCursor()

  // 3. WebGL — single global canvas
  const canvas = document.getElementById('app')
  const webgl = new WebGLApp({
    canvas,
    background: '#050505',
    backgroundAlpha: 0,
    postprocessing: false,
    maxPixelRatio: 1.75,
  })

  const heroBg = new HeroBg({ webgl })
  const helix = new Helix({ webgl })
  webgl.scene.add(helix)

  // Layered render: hero bg paints first, then WebGLApp's tick renders the
  // global scene (helix) on top with depth cleared. onUpdate runs before the
  // global render in WebGLApp.#tick, so no renderer monkey-patching needed.
  webgl.renderer.autoClear = false
  webgl.onUpdate(() => {
    webgl.renderer.clear(true, true, false)
    heroBg.render(webgl.dt)
    webgl.renderer.clearDepth()
  })

  webgl.start()

  document.documentElement.classList.add('is-ready')
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot)
} else {
  boot()
}
