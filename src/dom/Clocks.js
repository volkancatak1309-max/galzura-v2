/* Footer live clocks per timezone. */
export function initClocks() {
  const els = document.querySelectorAll('[data-tz]')
  if (!els.length) return
  const fmt = (tz) => {
    try {
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: tz,
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
      }).format(new Date())
    } catch { return '--:--:--' }
  }
  const update = () => els.forEach((el) => { el.textContent = fmt(el.dataset.tz) })
  update()
  setInterval(update, 1000)
}
