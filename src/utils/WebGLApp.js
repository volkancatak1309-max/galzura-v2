/* GALZURA — slim WebGLApp.
   Single global Three.js renderer + RAF loop. Active Theory pattern.
   No cannon, no mp4, no orbit controls. */
import { Color, PerspectiveCamera, Scene, Vector3, WebGLRenderer, HalfFloatType } from 'three'
import { EffectComposer, RenderPass } from 'postprocessing'

export default class WebGLApp {
  isRunning = false
  time = 0
  dt = 0
  #lastTime = performance.now()
  #updateListeners = []

  constructor({
    canvas,
    background = '#050505',
    backgroundAlpha = 1,
    fov = 45,
    near = 0.01,
    far = 200,
    cameraPosition = new Vector3(0, 0, 8),
    postprocessing = false,
    maxPixelRatio = 1.75,
  } = {}) {
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: !postprocessing,
      alpha: backgroundAlpha !== 1,
      powerPreference: 'high-performance',
    })
    this.canvas = canvas
    this.renderer.setClearColor(new Color(background), backgroundAlpha)
    this.maxPixelRatio = maxPixelRatio

    this.camera = new PerspectiveCamera(fov, 1, near, far)
    this.camera.position.copy(cameraPosition)
    this.camera.lookAt(new Vector3())

    this.scene = new Scene()
    this.gl = this.renderer.getContext()

    if (postprocessing) {
      const maxMultisampling = this.gl.getParameter(this.gl.MAX_SAMPLES)
      this.composer = new EffectComposer(this.renderer, {
        multisampling: Math.min(4, maxMultisampling),
        frameBufferType: HalfFloatType,
      })
      this.composer.addPass(new RenderPass(this.scene, this.camera))
    }

    window.addEventListener('resize', this.resize)
    window.addEventListener('orientationchange', this.resize)
    this.resize()
  }

  get width() { return window.innerWidth }
  get height() { return window.innerHeight }

  resize = () => {
    const w = window.innerWidth
    const h = window.innerHeight
    const pr = Math.min(window.devicePixelRatio, this.maxPixelRatio)
    this.renderer.setPixelRatio(pr)
    this.renderer.setSize(w, h, false)
    if (this.composer) this.composer.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.scene.traverse((child) => {
      if (typeof child.onResize === 'function') child.onResize({ width: w, height: h, pixelRatio: pr })
    })
    this.#updateListeners.forEach((fn) => fn.onResize && fn.onResize({ width: w, height: h, pixelRatio: pr }))
  }

  onUpdate(fn) { this.#updateListeners.push(fn); return () => {
    const i = this.#updateListeners.indexOf(fn)
    if (i >= 0) this.#updateListeners.splice(i, 1)
  } }

  start() {
    if (this.isRunning) return
    this.isRunning = true
    this.#lastTime = performance.now()
    this.#tick()
  }

  stop() { this.isRunning = false }

  #tick = (now = performance.now()) => {
    if (!this.isRunning) return
    const dtMs = now - this.#lastTime
    this.#lastTime = now
    this.dt = Math.min(dtMs / 1000, 1 / 30)
    this.time += this.dt

    this.scene.traverse((child) => {
      if (typeof child.update === 'function') child.update(this.dt, this.time)
    })
    this.#updateListeners.forEach((fn) => {
      if (typeof fn === 'function') fn(this.dt, this.time)
      else if (fn.update) fn.update(this.dt, this.time)
    })

    if (this.composer) this.composer.render(this.dt)
    else this.renderer.render(this.scene, this.camera)

    requestAnimationFrame(this.#tick)
  }
}
