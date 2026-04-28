/* Magnetic cursor: 8px gold dot + 40px ring on hover, lerp follow,
   magnetic pull on .magnetic elements (CTA buttons). */
export function initCursor() {
  if (window.matchMedia('(pointer: coarse)').matches) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

  const root = document.createElement('div')
  root.className = 'gz-cursor'
  root.innerHTML = '<span class="gz-cursor__dot"></span><span class="gz-cursor__ring"></span>'
  document.body.appendChild(root)

  const dot = root.querySelector('.gz-cursor__dot')
  const ring = root.querySelector('.gz-cursor__ring')

  const state = { mx: 0, my: 0, dx: 0, dy: 0, rx: 0, ry: 0 }
  const HOVER_SEL = 'a, button, .card, .magnetic, [data-magnetic]'

  window.addEventListener('mousemove', (e) => {
    state.mx = e.clientX
    state.my = e.clientY
  })

  document.addEventListener('mouseover', (e) => {
    if (e.target.closest && e.target.closest(HOVER_SEL)) root.classList.add('is-hover')
  })
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest && e.target.closest(HOVER_SEL)) root.classList.remove('is-hover')
  })

  // Magnetic pull
  document.querySelectorAll('[data-magnetic], .magnetic').forEach((el) => {
    const strength = parseFloat(el.dataset.magnetic || '14')
    el.addEventListener('mousemove', (e) => {
      const r = el.getBoundingClientRect()
      const cx = r.left + r.width / 2
      const cy = r.top + r.height / 2
      const px = (e.clientX - cx) / (r.width / 2)
      const py = (e.clientY - cy) / (r.height / 2)
      el.style.transform = `translate3d(${(px * strength).toFixed(2)}px, ${(py * strength).toFixed(2)}px, 0)`
    })
    el.addEventListener('mouseleave', () => {
      el.style.transform = ''
    })
  })

  const tick = () => {
    state.dx += (state.mx - state.dx) * 0.22
    state.dy += (state.my - state.dy) * 0.22
    state.rx += (state.mx - state.rx) * 0.12
    state.ry += (state.my - state.ry) * 0.12
    dot.style.transform = `translate3d(${state.dx.toFixed(2)}px, ${state.dy.toFixed(2)}px, 0) translate(-50%, -50%)`
    ring.style.transform = `translate3d(${state.rx.toFixed(2)}px, ${state.ry.toFixed(2)}px, 0) translate(-50%, -50%)`
    requestAnimationFrame(tick)
  }
  tick()
}
