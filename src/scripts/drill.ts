const cartridge = document.querySelector<HTMLElement>('.cartridge')!
const count = Number(cartridge.dataset.count)
const stops = [9, 10, 20, 37, 40]
const cells = Array.from(cartridge.querySelectorAll('.progress i'))
const play = document.querySelector<HTMLButtonElement>('#play')!
const step = document.querySelector<HTMLButtonElement>('#step')!
const wipe = document.querySelector<HTMLButtonElement>('#wipe')!
const opponent = document.querySelector<HTMLSelectElement>('#opponent')!
const text = (id: string, value: string) => (document.getElementById(id)!.textContent = value)

type Phase = 'commit' | 'wipe' | 'takeover' | 'restore' | 'verify'
let rows = 0
let kills = 0
let phase: Phase = 'commit'
let timer: number | undefined

function render() {
  const empty = phase === 'wipe' || phase === 'takeover' || phase === 'restore'
  const done = phase === 'verify' && rows === count
  const option = opponent.options[opponent.selectedIndex]
  const noReplica = option.dataset.integrity === 'no_replica'
  text('mode', option.text.replace(' default', '').replace(' aggressive', ''))
  text('acks', `${rows} / ${count} commits`)
  text('kills', `${kills} / ${stops.length} wipes`)
  text('disk', empty ? '0' : String(rows))
  text('r2', String(rows))
  text('async-disk', empty ? 'Disk 0' : done ? (noReplica ? 'Disk 0' : 'Restored') : 'Local WAL')
  text('async-r2', done ? (noReplica ? 'No replica' : 'Integrity ok') : 'Async R2')
  text(
    'event',
    {
      commit: rows
        ? `Millefeuille acknowledged commit ${rows} after R2 accepted the new head.`
        : 'Ready. First wipe after commit 9.',
      wipe: `Hard kill at row ${rows}. Both disks are empty. Litestream uploads may still be pending.`,
      restore: 'GET head, fetch the base if present, and replay committed deltas from R2…',
      takeover: 'PUT head (If-Match) claims a new epoch once state is verified. Fresh owner takes over.',
      verify: `Millefeuille · integrity_check = ok · ${rows}/${rows} rows verified.${done ? ' Drill complete.' : ''}`,
    }[phase],
  )

  cartridge.classList.toggle('wiped', phase === 'wipe')
  cartridge.classList.toggle('restoring', phase === 'takeover' || phase === 'restore')
  cells.forEach((cell, index) => {
    cell.classList.toggle('filled', index < rows)
    cell.classList.toggle('kill', stops.includes(index + 1))
  })
  document.getElementById('winner')!.hidden = !done
  cartridge
    .querySelectorAll<HTMLElement>('.loss')
    .forEach((el, i) => (el.hidden = !done || opponent.selectedIndex !== i))
  step.disabled = done
  wipe.disabled = kills === stops.length || empty
  play.classList.toggle('playing', timer !== undefined)
  play.querySelector('span')!.textContent = done ? 'Replay' : timer === undefined ? 'Play' : 'Pause'
}

function advance() {
  if (phase === 'wipe') phase = 'restore'
  else if (phase === 'restore') phase = 'takeover'
  else if (phase === 'takeover') phase = 'verify'
  else if (rows === stops[kills]) {
    kills++
    phase = 'wipe'
  } else {
    phase = 'commit'
    rows++
  }
}

function pause() {
  window.clearTimeout(timer)
  timer = undefined
}

function tick() {
  advance()
  const done = rows === count && phase === 'verify'
  timer = done ? undefined : window.setTimeout(tick, phase === 'commit' ? 350 : 1250)
  render()
}

function reset() {
  pause()
  rows = kills = 0
  phase = 'commit'
  render()
}

play.onclick = () => {
  if (timer !== undefined) {
    pause()
    render()
  } else {
    if (step.disabled) reset()
    tick()
  }
}

step.onclick = () => {
  pause()
  advance()
  render()
}

wipe.onclick = () => {
  const playing = timer !== undefined
  pause()
  rows = stops[kills]
  if (playing) tick()
  else {
    advance()
    render()
  }
}

document.getElementById('reset')!.onclick = reset
opponent.onchange = render
render()
