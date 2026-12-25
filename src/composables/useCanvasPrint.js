import { jsPDF } from 'jspdf'
import { t } from '../i18n'
import { binarizeImageData } from '../utils/bitmap'

const PRINT_WIDTH = 384

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = (err) => reject(err)
    img.src = src
  })
}

// Un emoji a color se imprime como mancha: se convierte a contorno para colorear
function emojiOutline(text, fontSize) {
  const side = Math.ceil(fontSize * 1.5)
  const canvas = document.createElement('canvas')
  canvas.width = side
  canvas.height = side
  const ctx = canvas.getContext('2d')
  ctx.font = `${fontSize}px system-ui, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, side / 2, side / 2)
  const pixels = ctx.getImageData(0, 0, side, side)
  const { previewData } = binarizeImageData(pixels, { mode: 'lineart', threshold: 220 })
  ctx.putImageData(previewData, 0, 0)
  return canvas
}

export function useCanvasPrint() {
  async function renderThermalBuffer(draft) {
    const width = draft.widthPx || PRINT_WIDTH
    const layers = draft.layers || []

    // Calcula altura dinámica según capas (mínimo 240 px)
    let maxBottom = 240
    for (const layer of layers) {
      const h = layer.height || 180
      const bottom = (layer.y || 0) + h * (layer.scale || 1) + 24
      if (bottom > maxBottom) maxBottom = bottom
    }
    const height = draft.heightPx || Math.min(Math.ceil(maxBottom), 2400)

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)

    for (const layer of layers) {
      ctx.save()
      ctx.globalAlpha = layer.opacity ?? 1
      const cx = (layer.x || 0) + ((layer.width || width) * (layer.scale || 1)) / 2
      const cy = (layer.y || 0) + ((layer.height || 120) * (layer.scale || 1)) / 2
      ctx.translate(cx, cy)
      ctx.rotate(((layer.rotation || 0) * Math.PI) / 180)
      ctx.scale(layer.scale || 1, layer.scale || 1)

      const w = layer.width || width
      const h = layer.height || 120

      if (layer.type === 'image' || layer.type === 'qr' || layer.type === 'drawing') {
        if (layer.src) {
          try {
            const img = await loadImage(layer.src)
            ctx.drawImage(img, -w / 2, -h / 2, w, h)
          } catch {
            // Si falla una capa externa, no aborta el resto de la etiqueta
          }
        }
      } else if (layer.type === 'emoji') {
        const outline = emojiOutline(layer.text || '', layer.fontSize || 32)
        ctx.globalCompositeOperation = 'multiply' // el blanco no tapa el dibujo
        ctx.drawImage(outline, -outline.width / 2, -outline.height / 2)
      } else if (layer.type === 'text') {
        ctx.fillStyle = layer.color || '#000000'
        const size = layer.fontSize || 32
        // Sin indicar estilo, el texto sale en negrita
        const weight = layer.bold === false ? 400 : 700
        ctx.font = `${layer.italic ? 'italic ' : ''}${weight} ${size}px system-ui, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(layer.text || '', 0, 0)
        if (layer.underline) {
          const lineWidth = ctx.measureText(layer.text || '').width
          ctx.fillRect(-lineWidth / 2, size * 0.46, lineWidth, Math.max(3, size / 12))
        }
      } else if (layer.type === 'checklist') {
        const items = layer.items || []
        ctx.fillStyle = '#000000'
        ctx.textAlign = 'left'
        ctx.textBaseline = 'top'
        ctx.font = '700 26px system-ui, sans-serif'
        ctx.fillText(layer.title || t('lists.fallback'), -w / 2 + 12, -h / 2 + 8)
        ctx.font = '600 22px system-ui, sans-serif'
        items.forEach((item, idx) => {
          const yPos = -h / 2 + 52 + idx * 38
          ctx.strokeStyle = '#000000'
          ctx.lineWidth = 3
          ctx.strokeRect(-w / 2 + 14, yPos + 2, 24, 24)
          ctx.fillText(item, -w / 2 + 48, yPos)
        })
      }

      ctx.restore()
    }

    const raw = ctx.getImageData(0, 0, width, height)
    const profile = draft.printProfile || {}
    const thermal = binarizeImageData(raw, {
      mode: profile.mode || 'threshold',
      threshold: profile.threshold ?? 180,
    })

    const previewCanvas = document.createElement('canvas')
    previewCanvas.width = width
    previewCanvas.height = height
    previewCanvas.getContext('2d').putImageData(thermal.previewData, 0, 0)

    return {
      width,
      height,
      bytesPerRow: thermal.bytesPerRow,
      raster: thermal.raster,
      previewCanvas,
      pngDataUrl: previewCanvas.toDataURL('image/png'),
    }
  }

  async function exportPdf(draft, { layout = 'ticket' } = {}) {
    const buffer = await renderThermalBuffer(draft)
    const aspect = buffer.height / buffer.width

    if (layout === 'a4') {
      const pdf = new jsPDF({ unit: 'mm', format: 'a4' })
      const targetW = 58
      const targetH = targetW * aspect
      const x = (210 - targetW) / 2
      pdf.addImage(buffer.pngDataUrl, 'PNG', x, 15, targetW, targetH)
      return pdf.output('blob')
    }

    const ticketW = 58
    const ticketH = Math.max(40, ticketW * aspect)
    const pdf = new jsPDF({
      unit: 'mm',
      format: [ticketW, ticketH],
    })
    pdf.addImage(buffer.pngDataUrl, 'PNG', 0, 0, ticketW, ticketH)
    return pdf.output('blob')
  }

  return {
    renderThermalBuffer,
    exportPdf,
  }
}