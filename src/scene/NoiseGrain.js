/* Animated film grain — postprocessing Effect.
   Per-frame Perlin-ish hash noise, 4-6% intensity, overlay-style blend. */
import { Effect } from 'postprocessing'
import { Uniform } from 'three'

const fragment = /* glsl */`
uniform float uTime;
uniform float uIntensity;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 p = uv * resolution;
  float n = hash21(p + uTime * 60.0);
  float grain = (n - 0.5) * uIntensity;
  // soft luminance preserve
  vec3 color = inputColor.rgb + grain;
  outputColor = vec4(color, inputColor.a);
}
`

export class NoiseGrainEffect extends Effect {
  constructor({ intensity = 0.08 } = {}) {
    super('NoiseGrainEffect', fragment, {
      uniforms: new Map([
        ['uTime', new Uniform(0)],
        ['uIntensity', new Uniform(intensity)],
      ]),
    })
  }
  update(renderer, inputBuffer, dt) {
    this.uniforms.get('uTime').value += dt
  }
}
