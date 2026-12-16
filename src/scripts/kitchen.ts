import { body, head, notebook, tray } from './sprite'

const monitor = document.querySelector<HTMLElement>('#tui')!
const frame = monitor.querySelector<HTMLElement>('.monitor')!
const canvas = monitor.querySelector('canvas')!
const ctx = canvas.getContext('2d')!
ctx.scale(2, 2)
const colors: Record<string, string> = {
  f: '#df9f64',
  c: '#fff0cb',
  w: '#fffef6',
  g: '#81b3c9',
  o: '#ffcd56',
  x: '#15243f',
  r: '#ff9783',
}
const scenes = ['idle', 'stacking', 'compacting', 'alert', 'sleeping'] as const
const captions = [
  'All layers shelved',
  'Stacking fresh layers',
  'Re-traying segment 6',
  'Check storage health',
  'Waiting for node…',
]
const health = ['HEALTHY', 'HEALTHY', 'COMPACTING', 'LOW SPACE', 'DISCONNECTED']
const motion = monitor.querySelector<HTMLButtonElement>('#motion')!
const buttons = monitor.querySelectorAll<HTMLButtonElement>('[aria-pressed]')
const put = (id: string, value: string) => (monitor.querySelector('#' + id)!.textContent = value)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let animated = !reduced.matches
let visible = false
let scene = 1
let tick = 0
let poll = 1
let accepted = 35
let written = 34
let durable = 30
let trace = '▁'.repeat(24)
let interval: number | undefined

function stamp(x: number, y: number, lines: string[]) {
  lines.forEach((line, row) => {
    for (let i = 0; i < line.length; i++) {
      if (line[i] === ' ') continue
      ctx.fillStyle = colors[line[i]]
      ctx.fillRect(x + i, y + row, 1, 1)
    }
  })
}

function draw() {
  const phase = tick % 20
  const pose = scenes[scene]
  const sleep = pose === 'sleeping'
  const stacking = pose === 'stacking'
  const lift = stacking ? Math.floor(Math.max(0, Math.min(6, phase, 13 - phase)) / 2) * 2 : 0
  const shift = Math.min(8, Math.max(0, (phase - 4) * 2))
  const slide = (Math.floor(tick / 2) % 4) * 2
  const y = Number(phase >= 8 && phase < 16) + (sleep ? 3 : 0)
  ctx.clearRect(0, 0, 52, 22)
  stamp(0, 12, body)
  stamp(4, y, head)
  for (const x of [10, 20]) {
    const blink = sleep || (tick % 43 >= 41 && pose !== 'alert')
    stamp(x, y + 8, blink ? [' ', 'xxx'] : ['wx', 'xx'])
  }

  if (pose === 'compacting') {
    stamp(12, 14, notebook)
    stamp(14 + slide, 17, ['gg'])
  } else if (stacking && shift < 8) {
    stamp(24, 14 - lift, Array(3).fill('f'.repeat(6 + shift)))
    stamp(28 + shift, 14 - lift, ['ccc', 'ccc'])
  } else if (sleep) {
    stamp(10, 18, ['cccccccccccc', 'cccccccccccc'])
    stamp(
      31 + Math.floor(phase / 5),
      4 - Math.floor(phase / 5),
      phase < 10 ? ['ccc', ' c ', 'ccc'] : ['wwwww', '   w', '  w', ' w', 'wwwww'],
    )
  } else if (pose === 'alert') {
    stamp(8, y + 7, ['xxxx        xxxx'])
    stamp(33, 2, ['rr', 'rr', 'rr', '  ', 'rr'])
  }
  const top = stacking ? 26 + shift : pose === 'compacting' ? 34 - slide : 34
  const numbers = [
    [' x ', 'xx ', ' x ', ' x ', 'xxx'],
    ['xxx', '  x', 'xxx', 'x  ', 'xxx'],
    ['xxx', '  x', 'xxx', '  x', 'xxx'],
  ]
  numbers.forEach((digits, i) => {
    const x = i === 2 ? top : 34
    const ty = 18 - 4 * i - (i === 2 ? lift : 0)
    stamp(x, ty, tray)
    ctx.save()
    ctx.scale(0.5, 0.5)
    stamp(x * 2 + 16, ty * 2 + 1, digits)
    ctx.restore()
  })
}

function sample() {
  const previous = durable
  poll++
  if (scenes[scene] === 'stacking') {
    written = accepted
    accepted++
    if (poll % 4 === 2) durable = written
  } else {
    written = durable = accepted
  }
  trace = trace.slice(1) + '▁▂▃▄▅▆▇█'[Math.min(7, durable - previous)]
}

function update() {
  const frontiers = [accepted, written, durable]
  put('poll', `poll ${poll} · 500 ms`)
  monitor.querySelectorAll('.meter').forEach((el, i) => {
    el.querySelector('b')!.textContent = String(frontiers[i])
    el.querySelector('i')!.style.width = (frontiers[i] / accepted) * 100 + '%'
  })
  put('lag', `${accepted - durable} unflushed`)
  put('tui-spark', trace)
  put('space', scene === 3 ? '82% used · LOW SPACE' : '1 MiB used · 8 KiB reserve')
  const progress = Math.floor(tick / 5) % 84
  put('compaction', scene === 2 ? `ACTIVE seg 6 · ${progress}/83` : 'IDLE · No active relocation')
}

function run() {
  window.clearInterval(interval)
  motion.textContent = animated ? 'Pause' : 'Animate'
  draw()
  update()
  if (visible && animated) {
    interval = window.setInterval(() => {
      tick++
      draw()
      if (tick % 5 === 0) {
        sample()
        update()
      }
    }, 100)
  }
}

function select(index: number) {
  const changed = index !== scene
  scene = index
  tick = 0
  if (changed) sample()
  buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)))
  frame.classList.toggle('sleeping', index === 4)
  frame.classList.toggle('alert', index === 3)
  put('caption', captions[index])
  put('health', health[index])
  run()
}

buttons.forEach((button, i) => (button.onclick = () => select(i)))
motion.onclick = () => {
  animated = !animated
  run()
}
reduced.onchange = () => {
  animated = !reduced.matches
  run()
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting
  run()
}).observe(frame)
select(scene)
