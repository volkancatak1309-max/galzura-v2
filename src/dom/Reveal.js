/* Character/word split + ScrollTrigger reveals.
   Free SplitText alternative — splits per char/word with clip-path masks. */
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

function splitChars(el) {
  if (el.dataset.gzSplit === 'done') return
  const text = el.textContent
  el.textContent = ''
  const frag = document.createDocumentFragment()
  text.split('').forEach((ch) => {
    if (ch === ' ') {
      frag.appendChild(document.createTextNode(' '))
      return
    }
    const wrap = document.createElement('span')
    wrap.className = 'gz-char'
    const inner = document.createElement('span')
    inner.className = 'gz-char__inner'
    inner.textContent = ch
    wrap.appendChild(inner)
    frag.appendChild(wrap)
  })
  el.appendChild(frag)
  el.dataset.gzSplit = 'done'
}

function splitWords(el) {
  if (el.dataset.gzSplit === 'done') return
  const html = el.innerHTML
  el.innerHTML = ''
  const tokens = html.split(/(<[^>]+>|\s+)/g)
  let buf = ''
  tokens.forEach((tok) => {
    if (/^<[^>]+>$/.test(tok)) {
      if (buf) flushWords(buf, el)
      buf = ''
      el.insertAdjacentHTML('beforeend', tok)
    } else {
      buf += tok
    }
  })
  if (buf) flushWords(buf, el)
  el.dataset.gzSplit = 'done'
}

function flushWords(text, container) {
  text.split(/(\s+)/).forEach((part) => {
    if (/^\s+$/.test(part)) {
      container.appendChild(document.createTextNode(part))
      return
    }
    if (!part) return
    const wrap = document.createElement('span')
    wrap.className = 'gz-word'
    const inner = document.createElement('span')
    inner.className = 'gz-word__inner'
    inner.textContent = part
    wrap.appendChild(inner)
    container.appendChild(wrap)
  })
}

export function initReveals() {
  // Headline character reveal — power4.out, 60ms stagger
  document.querySelectorAll('[data-reveal="chars"]').forEach((el) => {
    splitChars(el)
    const chars = el.querySelectorAll('.gz-char__inner')
    gsap.set(chars, { yPercent: 110 })
    ScrollTrigger.create({
      trigger: el,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to(chars, {
          yPercent: 0,
          duration: 1.1,
          ease: 'power4.out',
          stagger: 0.06,
        })
      },
    })
  })

  // Word reveal
  document.querySelectorAll('[data-reveal="words"]').forEach((el) => {
    splitWords(el)
    const words = el.querySelectorAll('.gz-word__inner')
    gsap.set(words, { yPercent: 110 })
    ScrollTrigger.create({
      trigger: el,
      start: 'top 80%',
      once: true,
      onEnter: () => {
        gsap.to(words, {
          yPercent: 0,
          duration: 1.0,
          ease: 'power3.out',
          stagger: 0.045,
        })
      },
    })
  })

  // Generic fade-up
  document.querySelectorAll('[data-reveal="up"]').forEach((el) => {
    gsap.set(el, { opacity: 0, y: 32 })
    ScrollTrigger.create({
      trigger: el,
      start: 'top 80%',
      once: true,
      onEnter: () => gsap.to(el, { opacity: 1, y: 0, duration: 1.0, ease: 'power3.out', delay: parseFloat(el.dataset.delay || 0) }),
    })
  })

  // Counters
  document.querySelectorAll('[data-counter]').forEach((el) => {
    const target = parseInt(el.dataset.counter, 10) || 0
    const suffix = el.dataset.suffix || ''
    const obj = { v: 0 }
    ScrollTrigger.create({
      trigger: el,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        gsap.to(obj, {
          v: target,
          duration: 2.4,
          ease: 'power3.out',
          onUpdate: () => { el.textContent = Math.floor(obj.v).toLocaleString('en-US') + suffix },
        })
      },
    })
  })
}
