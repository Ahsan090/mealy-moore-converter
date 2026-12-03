export function download(filename: string, data: Blob | string, type = 'text/plain') {
  const blob = typeof data === 'string' ? new Blob([data], { type }) : data
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function svgToString(svg: SVGSVGElement): { text: string; width: number; height: number } {
  const clone = svg.cloneNode(true) as SVGSVGElement
  const vb = svg.viewBox.baseVal
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('width', String(vb.width))
  clone.setAttribute('height', String(vb.height))
  clone.removeAttribute('class')
  clone.removeAttribute('style')
  return { text: new XMLSerializer().serializeToString(clone), width: vb.width, height: vb.height }
}

export function downloadSvg(svg: SVGSVGElement, filename: string) {
  download(filename, svgToString(svg).text, 'image/svg+xml')
}

export async function downloadPng(svg: SVGSVGElement, filename: string, scale = 2) {
  const { text, width, height } = svgToString(svg)
  const url = URL.createObjectURL(new Blob([text], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const img = new Image()
    await new Promise<void>((res, rej) => {
      img.onload = () => res()
      img.onerror = () => rej(new Error('Could not render the diagram.'))
      img.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = width * scale
    canvas.height = height * scale
    const ctx = canvas.getContext('2d')!
    ctx.scale(scale, scale)
    ctx.drawImage(img, 0, 0, width, height)
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'))
    if (blob) download(filename, blob)
  } finally {
    URL.revokeObjectURL(url)
  }
}
