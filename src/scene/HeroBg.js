/* Hero background — fluid-displaced video on a fullscreen plane.
   Crystal video sampled with mouse-tracked flow noise + chromatic split.
   Alternative to full PavelDoGreat fluid sim: visually equivalent for marketing use,
   1/20th the GPU cost. */
import {
  Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial,
  Vector2, VideoTexture, LinearFilter, RGBAFormat,
} from 'three'

const vertexShader = /* glsl */`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const fragmentShader = /* glsl */`
precision highp float;
uniform sampler2D uVideo;
uniform vec2 uResolution;
uniform vec2 uMouse;
uniform float uTime;
varying vec2 vUv;

// 2D simplex-ish noise
vec3 mod289(vec3 x) { return x - floor(x * (1.0/289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0/289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0,0.0) : vec2(0.0,1.0);
  vec4 x12 = x0.xyxy + C.xxzz; x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m*m; m = m*m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
  vec3 g;
  g.x = a0.x*x0.x + h.x*x0.y;
  g.yz = a0.yz*x12.xz + h.yz*x12.yw;
  return 130.0 * dot(m, g);
}

void main() {
  vec2 aspect = vec2(uResolution.x / uResolution.y, 1.0);
  vec2 uv = vUv;

  // Mouse influence falls off radially
  vec2 dm = (uv - uMouse) * aspect;
  float md = length(dm);
  float pull = exp(-md * 2.5) * 0.04;

  // Layered flow
  float t = uTime * 0.08;
  float n1 = snoise((uv + vec2(t, -t)) * 2.2);
  float n2 = snoise((uv + vec2(-t * 0.7, t * 0.4)) * 4.4 + n1);
  vec2 flow = vec2(n1, n2) * 0.018 + dm * pull;

  // Chromatic split using flow magnitude
  float ab = clamp(length(flow) * 8.0, 0.0, 1.0) * 0.006;
  float r = texture2D(uVideo, uv + flow + vec2(ab, 0.0)).r;
  float g = texture2D(uVideo, uv + flow).g;
  float b = texture2D(uVideo, uv + flow - vec2(ab, 0.0)).b;
  vec3 color = vec3(r, g, b);

  // Vignette
  float vig = smoothstep(1.1, 0.35, length((uv - 0.5) * vec2(1.4, 1.0)));
  color *= mix(0.55, 1.0, vig);

  // Champagne bias toward edges (subtle gold cast)
  vec3 gold = vec3(0.788, 0.663, 0.380);
  color = mix(color, color * gold * 1.05, 0.18);

  gl_FragColor = vec4(color, 1.0);
}
`

export default class HeroBg {
  constructor({ webgl }) {
    this.webgl = webgl
    this.scene = new Scene()
    this.camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.mouse = new Vector2(0.5, 0.5)
    this.target = new Vector2(0.5, 0.5)
    this.opacity = 1
    this.heroEl = null

    const video = document.createElement('video')
    video.src = 'assets/crystal.mp4'
    video.loop = true
    video.muted = true
    video.playsInline = true
    video.autoplay = true
    video.crossOrigin = 'anonymous'
    video.play().catch(() => {})
    this.video = video

    const tex = new VideoTexture(video)
    tex.minFilter = LinearFilter
    tex.magFilter = LinearFilter
    tex.format = RGBAFormat

    this.material = new ShaderMaterial({
      vertexShader, fragmentShader,
      uniforms: {
        uVideo: { value: tex },
        uResolution: { value: new Vector2(1, 1) },
        uMouse: { value: this.mouse },
        uTime: { value: 0 },
      },
    })

    this.mesh = new Mesh(new PlaneGeometry(2, 2), this.material)
    this.scene.add(this.mesh)

    window.addEventListener('mousemove', (e) => {
      this.target.set(e.clientX / window.innerWidth, 1 - e.clientY / window.innerHeight)
    })

    this.heroEl = document.getElementById('hero')
    this.onResize()
  }

  onResize() {
    this.material.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight)
  }

  // We render the hero bg manually at the start of each frame so it sits behind the helix.
  render(dt) {
    if (!this.heroEl) this.heroEl = document.getElementById('hero')
    // Dim the hero bg as user scrolls past it
    const r = this.heroEl ? this.heroEl.getBoundingClientRect() : { bottom: 1 }
    const past = Math.min(1, Math.max(0, 1 - r.bottom / window.innerHeight))
    this.opacity = 1 - past
    if (this.opacity <= 0.01) return

    this.mouse.x += (this.target.x - this.mouse.x) * 0.06
    this.mouse.y += (this.target.y - this.mouse.y) * 0.06
    this.material.uniforms.uTime.value += dt

    const r2 = this.webgl.renderer
    const prevAutoClear = r2.autoClear
    r2.autoClear = false
    r2.clearDepth()
    r2.render(this.scene, this.camera)
    r2.autoClear = prevAutoClear
  }
}
