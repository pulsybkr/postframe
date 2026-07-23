export type ProjectFormatId = 'square' | 'portrait' | 'story' | 'landscape' | 'custom'

export type ProjectFormat = {
  id: ProjectFormatId
  label: string
  description: string
  width: number
  height: number
}

export type ProjectDraft = {
  id: string
  name: string
  format: ProjectFormat
  background?: string
  image?: {
    name: string
    url: string
    file?: File
  }
  renderedImage?: Blob
  renderedImageUrl?: string
  content?: Record<string, unknown>
}

export const projectFormats: ProjectFormat[] = [
  { id: 'square', label: 'Carré', description: 'Instagram post', width: 1080, height: 1080 },
  { id: 'portrait', label: 'Portrait', description: 'Instagram portrait', width: 1080, height: 1350 },
  { id: 'story', label: 'Vertical', description: 'Story, Reel ou TikTok', width: 1080, height: 1920 },
  { id: 'landscape', label: 'Paysage', description: 'YouTube ou présentation', width: 1920, height: 1080 },
]

const maximumProjectNameLength = 60

export function deriveProjectName(fileName: string) {
  const baseName = fileName
    .replace(/\.[^/.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!baseName) return 'Nouveau projet'
  if (baseName.length <= maximumProjectNameLength) return baseName
  return `${baseName.slice(0, maximumProjectNameLength - 1).trimEnd()}…`
}
