const AVATAR_EVENT = 'wg_avatar_updated'

export function getUserAvatar(userId?: string): string | null {
  if (!userId) return null
  try {
    return localStorage.getItem(`wg_avatar_${userId}`)
  } catch {
    return null
  }
}

export function setUserAvatar(userId: string, dataUrl: string | null) {
  try {
    if (dataUrl) {
      localStorage.setItem(`wg_avatar_${userId}`, dataUrl)
    } else {
      localStorage.removeItem(`wg_avatar_${userId}`)
    }
    window.dispatchEvent(new Event(AVATAR_EVENT))
  } catch {
    // Ignore storage quota errors
  }
}

export function onAvatarChange(cb: () => void): () => void {
  window.addEventListener(AVATAR_EVENT, cb)
  return () => window.removeEventListener(AVATAR_EVENT, cb)
}

export async function compressAvatarImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const size = 256
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('Canvas unavailable'))
        const minSide = Math.min(img.width, img.height)
        const sx = (img.width - minSide) / 2
        const sy = (img.height - minSide) / 2
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size)
        resolve(canvas.toDataURL('image/jpeg', 0.85))
      }
      img.onerror = () => reject(new Error('Invalid image file'))
      img.src = String(reader.result)
    }
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.readAsDataURL(file)
  })
}
