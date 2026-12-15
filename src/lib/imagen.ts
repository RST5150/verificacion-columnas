// Reduce una foto del celular (varios MB) a un JPEG liviano antes de subirla:
// el Apps Script recibe el archivo en base64 dentro de un POST JSON.
const MAX_LADO = 1600
const CALIDAD = 0.75

export async function comprimirFoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('El archivo elegido no es una imagen.')

  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const escala = Math.min(1, MAX_LADO / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * escala)
  canvas.height = Math.round(bitmap.height * escala)

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('No se pudo procesar la imagen.')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  return canvas.toDataURL('image/jpeg', CALIDAD)
}

// "data:image/jpeg;base64,AAAA" -> "AAAA"
export const dataUrlToBase64 = (dataUrl: string) => dataUrl.slice(dataUrl.indexOf(',') + 1)
