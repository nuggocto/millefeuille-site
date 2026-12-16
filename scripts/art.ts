import { Resvg } from '@resvg/resvg-js'
import opentype from 'opentype.js'

const part = (name: string) => Bun.file(`src/art/${name}.svg`).text()
const svg = (box: string, content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${box}">${content.replaceAll('<use href=', '<use xlink:href=')}</svg>`
const ink = (content: string, width = 2.15) =>
  `<g stroke="#29303e" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round">${content}</g>`
const paints = await part('paints')
const face = await part('portrait')
const portrait = svg('199 31 246 253', paints + ink(face, 3.5))
const mark = await part('icon')
const icon = svg('0 0 64 64', mark)
const touchIcon = svg('0 0 180 180',
  `<path fill="#fffbf2" d="M0 0H180V180H0Z"/><g transform="translate(18 18) scale(2.25)">${mark}</g>`)
await Bun.write('public/mille.svg', portrait)
await Bun.write('public/favicon.svg', icon)
await Bun.write('public/apple-touch-icon.png', new Resvg(touchIcon).render().asPng())

const scene = (await part('planet')) + (await part('mille')) + face
const sky = await part('sky')
const illustrate = (props: string) =>
  paints + ink(sky + `<g filter="url(#pen)"><g filter="url(#pigment)">${scene + props}</g></g>`)
const hero = illustrate((await part('ledger')) + (await part('trays'))) + ink(await part('satellite'))
const lost = illustrate(await part('lantern'))
await Bun.write('src/hero.svg', svg('0 0 680 580', hero))
await Bun.write('src/lost.svg', svg('0 0 680 580', lost))

const font = async (name: string, weight: number) =>
  opentype.parse(
    await Bun.file(`node_modules/@fontsource/${name}/files/${name}-latin-${weight}-normal.woff`).arrayBuffer(),
  )
const hand = await font('caveat', 500)
const serif = await font('lora', 400)
const mono = await font('ibm-plex-mono', 600)
const line = (f: opentype.Font, size: number, x: number, y: number, s: string) =>
  `<path fill="#20375a" d="${f.getPath(s, x, y, size).toPathData(2)}"/>`
const card = svg(
  '0 0 1200 630',
  `
  <path fill="#fffaf0" d="M0 0h1200v630H0z"/>
  <g transform="translate(537 16) scale(1.02)">${hero}</g>
  <use href="#aster" transform="translate(479 132) rotate(18) scale(.8)"/>
  <use href="#aster" transform="translate(198 77) rotate(-8) scale(.45)"/>
  <use href="#aster" transform="translate(525 499) rotate(10) scale(.65)"/>
  ${line(mono, 16, 86, 171, '4 KiB BLOCK STORAGE    /    ZIG')}
  ${line(hand, 130, 68, 294, 'Millefeuille')}
  <path fill="#f3c64c" d="M86 325Q302 296 538 314Q367 311 141 330L157 326Z"/>
  ${line(serif, 22, 86, 390, 'SQLite on ephemeral disks. Recover every')}
  ${line(serif, 22, 86, 426, 'acknowledged commit from Cloudflare R2.')}
  ${line(mono, 16, 86, 535, 'MILLE-FEUILLE.ORG')}`,
)
await Bun.write('public/og.png', new Resvg(card).render().asPng())
