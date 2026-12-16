import { readFileSync } from 'node:fs'

const data = (path: string, type: string) =>
  `data:${type};base64,${readFileSync('dist' + path).toString('base64')}`

for (const name of ['index.html', '404.html']) {
  const page = await Bun.file('dist/' + name).text()
  const local = page
    .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, href) => {
      const css = readFileSync('dist' + href, 'utf8').replace(
        /url\((\/[^)]+\.woff2)\)/g,
        (_, path) => `url(${data(path, 'font/woff2')})`,
      )
      return `<style>${css}</style>`
    })
    .replaceAll('/favicon.svg', data('/favicon.svg', 'image/svg+xml'))
    .replaceAll('/apple-touch-icon.png', data('/apple-touch-icon.png', 'image/png'))
    .replaceAll('/mille.svg', data('/mille.svg', 'image/svg+xml'))
    .replaceAll('href="/"', 'href="./index.html"')
    .replaceAll('/#', name === 'index.html' ? '#' : './index.html#')
  await Bun.write('review/' + name, local)
}
