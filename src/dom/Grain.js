/* CSS-canvas film grain — animated noise overlay.
   Cheap (2D ctx, ~6% opacity), no shader compile, perfect for marketing. */
export function initGrain() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const canvas = document.createElement('canvas')
  canvas.className = 'gz-grain'
  document.body.appendChild(canvas)
  const ctx = canvas.getContext('2d')

  const SIZE = 220
  canvas.width = SIZE
  canvas.height = SIZE

  const draw = () => {
    const img = ctx.createImageData(SIZE, SIZE)
    const data = img.data
    for (let i = 0; i < data.length; i += 4) {
      const v = (Math.random() * 255) | 0
      data[i] = v; data[i + 1] = v; data[i + 2] = v; data[i + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
  }

  let last = 0
  const tick = (now) => {
    if (now - last > 60) {
      draw()
      last = now
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}
