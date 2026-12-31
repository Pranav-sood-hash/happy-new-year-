const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_FILE_BYTES = 10 * 1024 * 1024
const MAX_EDGE_PX = 1600

export interface ProcessedImageResult {
  dataUrl: string
  width: number
  height: number
}

export const processUploadedPhoto = async (
  file: File
): Promise<ProcessedImageResult> => {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error('Please upload a JPG, PNG, or WebP image.')
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('Image must be 10 MB or smaller.')
  }

  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not decode this image file.'))
      el.src = objectUrl
    })

    const naturalW = img.naturalWidth || img.width
    const naturalH = img.naturalHeight || img.height
    if (!naturalW || !naturalH) {
      throw new Error('Invalid image dimensions.')
    }

    const longest = Math.max(naturalW, naturalH)
    const ratio = longest > MAX_EDGE_PX ? MAX_EDGE_PX / longest : 1
    const targetW = Math.max(1, Math.round(naturalW * ratio))
    const targetH = Math.max(1, Math.round(naturalH * ratio))

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas unavailable for image processing.')
    }

    ctx.drawImage(img, 0, 0, targetW, targetH)
    const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
    const dataUrl =
      outputMime === 'image/png'
        ? canvas.toDataURL('image/png')
        : canvas.toDataURL('image/jpeg', 0.86)

    return {
      dataUrl,
      width: targetW,
      height: targetH,
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
