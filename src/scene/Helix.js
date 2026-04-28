/* DNA helix particle system, scroll-driven morphs into 4 forms.
   Active under #services section. */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group,
  Points, ShaderMaterial, Vector2, Vector3,
} from 'three'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const GOLD = new Color('#C9A961')
const GOLD_BRIGHT = new Color('#E8CB7A')

const vertexShader = /* glsl */`
attribute float aSize;
attribute float aSeed;
varying vec3 vColor;
varying float vEdgeFade;
uniform float uTime;
uniform float uPixelRatio;
void main() {
  vColor = color;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float pulse = 0.85 + 0.25 * sin(uTime * 1.2 + aSeed * 6.28);
  gl_PointSize = aSize * pulse * uPixelRatio * (320.0 / -mv.z);
  vec4 proj = projectionMatrix * mv;
  vec2 ndc = proj.xy / proj.w;
  float radial = length(ndc * vec2(0.95, 0.95));
  vEdgeFade = smoothstep(1.25, 0.7, radial);
  gl_Position = proj;
}
`

const fragmentShader = /* glsl */`
varying vec3 vColor;
varying float vEdgeFade;
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  float a = smoothstep(0.5, 0.0, d);
  a *= a * vEdgeFade;
  gl_FragColor = vec4(vColor, a);
}
`

export default class Helix extends Group {
  constructor({ webgl }) {
    super()
    this.webgl = webgl
    this.progress = 0
    this.mouse = { nx: 0, ny: 0 }

    const N = 1400
    const PER_STRAND = N / 2
    const HELIX_LEN = 90
    const RADIUS = 1.7
    const TURNS = 10
    this.N = N
    this.HELIX_LEN = HELIX_LEN

    const basePos = new Float32Array(N * 3)
    const colors = new Float32Array(N * 3)
    const sizes = new Float32Array(N)
    const seeds = Float32Array.from({ length: N }, () => Math.random())
    const sceneTargets = [
      new Float32Array(N * 3), new Float32Array(N * 3),
      new Float32Array(N * 3), new Float32Array(N * 3),
    ]

    for (let i = 0; i < PER_STRAND; i++) {
      const t = i / (PER_STRAND - 1)
      const y = -HELIX_LEN / 2 + t * HELIX_LEN
      const angle = t * Math.PI * 2 * TURNS
      basePos[i * 3 + 0] = Math.cos(angle) * RADIUS
      basePos[i * 3 + 1] = y
      basePos[i * 3 + 2] = Math.sin(angle) * RADIUS
      const j = PER_STRAND + i
      basePos[j * 3 + 0] = Math.cos(angle + Math.PI) * RADIUS
      basePos[j * 3 + 1] = y
      basePos[j * 3 + 2] = Math.sin(angle + Math.PI) * RADIUS
      const accent = (i % 19 === 0)
      const c = accent ? GOLD_BRIGHT : GOLD
      colors.set([c.r, c.g, c.b], i * 3)
      colors.set([c.r, c.g, c.b], j * 3)
      sizes[i] = accent ? 6 : 2.4
      sizes[j] = accent ? 6 : 2.4
    }

    // Scene 1 — cubic lattice
    for (let k = 0; k < N; k++) {
      const ix = k % 12, iy = Math.floor(k / 12) % 12, iz = Math.floor(k / 144) % 12
      sceneTargets[0][k * 3 + 0] = (ix - 5.5) * 0.55 + (Math.random() - 0.5) * 0.1
      sceneTargets[0][k * 3 + 1] = (iy - 5.5) * 0.55 + (Math.random() - 0.5) * 0.1
      sceneTargets[0][k * 3 + 2] = (iz - 5.5) * 0.55 + (Math.random() - 0.5) * 0.1
    }
    // Scene 2 — rising column
    for (let k = 0; k < N; k++) {
      const a = Math.random() * Math.PI * 2
      const r = 0.5 + Math.random() * 1.4
      sceneTargets[1][k * 3 + 0] = Math.cos(a) * r
      sceneTargets[1][k * 3 + 1] = (Math.random() * 2 - 1) * 6
      sceneTargets[1][k * 3 + 2] = Math.sin(a) * r
    }
    // Scene 3 — sphere shell
    for (let k = 0; k < N; k++) {
      const u = Math.random(), v = Math.random()
      const theta = 2 * Math.PI * u, phi = Math.acos(2 * v - 1)
      const r = 3.4 + (Math.random() - 0.5) * 0.6
      sceneTargets[2][k * 3 + 0] = r * Math.sin(phi) * Math.cos(theta)
      sceneTargets[2][k * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) - 0.8
      sceneTargets[2][k * 3 + 2] = r * Math.cos(phi)
    }
    // Scene 4 — orbital rings
    for (let k = 0; k < N; k++) {
      const ring = Math.floor(k / (N / 6))
      const a = (k / (N / 6)) * Math.PI * 2
      const r = 1.5 + ring * 0.9
      const tilt = Math.sin(ring * 1.2) * 0.5
      sceneTargets[3][k * 3 + 0] = Math.cos(a) * r
      sceneTargets[3][k * 3 + 1] = Math.sin(a) * r * 0.6 + tilt * r
      sceneTargets[3][k * 3 + 2] = Math.sin(a + ring) * r * 0.4
    }

    this.basePos = basePos
    this.sceneTargets = sceneTargets
    this.tmpPos = new Float32Array(basePos)

    const geom = new BufferGeometry()
    geom.setAttribute('position', new BufferAttribute(this.tmpPos, 3))
    geom.setAttribute('color', new BufferAttribute(colors, 3))
    geom.setAttribute('aSize', new BufferAttribute(sizes, 1))
    geom.setAttribute('aSeed', new BufferAttribute(seeds, 1))

    const mat = new ShaderMaterial({
      transparent: true, depthWrite: false, blending: AdditiveBlending, vertexColors: true,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: webgl.renderer.getPixelRatio() },
      },
      vertexShader, fragmentShader,
    })

    this.geom = geom
    this.mat = mat
    this.points = new Points(geom, mat)
    this.add(this.points)
    this.visible = false

    window.addEventListener('mousemove', (e) => {
      this.mouse.nx = (e.clientX / window.innerWidth - 0.5) * 2
      this.mouse.ny = (e.clientY / window.innerHeight - 0.5) * 2
    })

    queueMicrotask(() => this.bindScroll())
  }

  bindScroll() {
    const section = document.getElementById('services')
    if (!section) return
    ScrollTrigger.create({
      trigger: section,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => {
        this.progress = self.progress
        // visible only while in view
        this.visible = self.progress > 0 && self.progress < 1
      },
    })
  }

  onResize({ pixelRatio }) {
    this.mat.uniforms.uPixelRatio.value = pixelRatio
  }

  update(dt, time) {
    if (!this.visible) return
    this.mat.uniforms.uTime.value = time

    const p = this.progress
    const stops = [
      { center: 0.18, target: 0 },
      { center: 0.42, target: 1 },
      { center: 0.66, target: 2 },
      { center: 0.88, target: 3 },
    ]
    let dom = 0
    for (let i = 0; i < stops.length; i++) {
      if (Math.abs(p - stops[i].center) < Math.abs(p - stops[dom].center)) dom = i
    }
    const dist = Math.abs(p - stops[dom].center)
    const morph = Math.max(0, 1 - dist / 0.16)
    const target = this.sceneTargets[stops[dom].target]
    const N = this.N
    const tmp = this.tmpPos
    const base = this.basePos

    const torsion = this.mouse.nx * 0.6 + Math.sin(time * 0.2) * 0.05
    for (let i = 0; i < N; i++) {
      const i3 = i * 3
      const seed = (i * 0.3127) % 1
      const noiseX = Math.sin(time * 0.4 + seed * 9.0) * 0.15
      const noiseY = Math.cos(time * 0.35 + seed * 7.0) * 0.15

      const bx = base[i3], by = base[i3 + 1], bz = base[i3 + 2]
      const tx = target[i3], ty = target[i3 + 1], tz = target[i3 + 2]
      const cs = Math.cos(torsion + by * 0.06)
      const sn = Math.sin(torsion + by * 0.06)
      const rx = bx * cs - bz * sn
      const rz = bx * sn + bz * cs

      tmp[i3] = rx * (1 - morph) + tx * morph + noiseX * morph
      tmp[i3 + 1] = by * (1 - morph) + ty * morph + noiseY * morph
      tmp[i3 + 2] = rz * (1 - morph) + tz * morph
    }
    this.geom.attributes.position.needsUpdate = true

    // camera descent (writes to webgl.camera) — only while helix active
    const cam = this.webgl.camera
    const startY = this.HELIX_LEN / 2 - 4
    const endY = -this.HELIX_LEN / 2 + 4
    const camY = startY + (endY - startY) * p
    const orbitR = 7.5 + Math.sin(time * 0.18) * 0.6 + morph * 1.5
    const orbitA = time * 0.05 + p * Math.PI * 0.6 + this.mouse.nx * 0.4
    cam.position.x = Math.cos(orbitA) * orbitR
    cam.position.z = Math.sin(orbitA) * orbitR
    cam.position.y = camY + this.mouse.ny * 0.6
    cam.lookAt(0, camY - 2, 0)

    this.points.rotation.y = time * 0.02
  }
}
