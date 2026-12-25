const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
]

function toLuminanceBuffer(imageData) {
  const { width, height, data } = imageData
  const lum = new Float32Array(width * height)

  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    const alpha = data[i + 3] / 255
    // Compone sobre blanco para evitar que la transparencia salga negra
    const rComp = r * alpha + 255 * (1 - alpha)
    const gComp = g * alpha + 255 * (1 - alpha)
    const bComp = b * alpha + 255 * (1 - alpha)
    lum[p] = 0.299 * rComp + 0.587 * gComp + 0.114 * bComp
  }

  return lum
}

function computeLineArtMask(lum, width, height, threshold = 180) {
  const mask = new Uint8Array(width * height)
  const edgeLimit = Math.max(25, 255 - threshold * 0.65)

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x
      const gx =
        -lum[idx - width - 1] -
        2 * lum[idx - 1] -
        lum[idx + width - 1] +
        lum[idx - width + 1] +
        2 * lum[idx + 1] +
        lum[idx + width + 1]
      const gy =
        -lum[idx - width - 1] -
        2 * lum[idx - width] -
        lum[idx - width + 1] +
        lum[idx + width - 1] +
        2 * lum[idx + width] +
        lum[idx + width + 1]
      const mag = Math.hypot(gx, gy)
      mask[idx] = mag > edgeLimit ? 1 : 0
    }
  }

  return mask
}

export function binarizeImageData(
  imageData,
  { mode = 'threshold', threshold = 180 } = {}
) {
  const { width, height } = imageData
  const lum = toLuminanceBuffer(imageData)
  const bits = new Uint8Array(width * height)

  if (mode === 'lineart') {
    const edges = computeLineArtMask(lum, width, height, threshold)
    for (let i = 0; i < bits.length; i++) {
      bits[i] = edges[i] || lum[i] < 45 ? 1 : 0
    }
  } else if (mode === 'dither') {
    const bias = (threshold - 128) * 0.45
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x
        const matrixVal = ((BAYER_4X4[y & 3][x & 3] + 0.5) / 16 - 0.5) * 140
        bits[idx] = lum[idx] + matrixVal + bias < 128 ? 1 : 0
      }
    }
  } else {
    for (let i = 0; i < bits.length; i++) {
      bits[i] = lum[i] < threshold ? 1 : 0
    }
  }

  const previewData = new ImageData(width, height)
  const out = previewData.data
  for (let i = 0, p = 0; i < bits.length; i++, p += 4) {
    const v = bits[i] ? 0 : 255 // 1 = negro, 0 = blanco
    out[p] = v
    out[p + 1] = v
    out[p + 2] = v
    out[p + 3] = 255
  }

  const bytesPerRow = Math.ceil(width / 8)
  const raster = new Uint8Array(bytesPerRow * height)

  for (let y = 0; y < height; y++) {
    for (let byteX = 0; byteX < bytesPerRow; byteX++) {
      let byteVal = 0
      for (let bit = 0; bit < 8; bit++) {
        const x = byteX * 8 + bit
        if (x < width && bits[y * width + x] === 1) {
          byteVal |= 1 << (7 - bit)
        }
      }
      raster[y * bytesPerRow + byteX] = byteVal
    }
  }

  return {
    width,
    height,
    bytesPerRow,
    previewData,
    raster,
  }
}