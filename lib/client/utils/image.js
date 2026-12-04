/** 将用户选择的图片压缩为 data URL，控制多模态请求的体积。 */
export async function fileToAttachment(file, { maxSize = 1024, quality = 0.8 } = {}) {
  if (!file || typeof file.type !== 'string' || !file.type.startsWith('image/')) {
    throw new Error('请选择图片文件。')
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('图片不能超过 12 MB。')
  }

  const url = URL.createObjectURL(file)
  try {
    const image = await new Promise((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('图片读取失败。'))
      el.src = url
    })

    const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    const context = canvas.getContext('2d')
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    return {
      type: 'image',
      url: canvas.toDataURL('image/jpeg', quality),
      name: file.name || 'image.jpg'
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}
