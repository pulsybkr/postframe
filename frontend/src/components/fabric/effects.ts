import { filters, type FabricObject } from 'fabric'
import { objectMeta } from './objectHelpers'
import type { CanvasAdjustments, ImageFilter } from './types'

export function clampFilterIntensity(intensity: number) {
  return Math.max(0, Math.min(100, Math.round(intensity)))
}

export function createFilter(filter: Exclude<ImageFilter, 'none'>) {
  if (filter === 'grayscale') return new filters.Grayscale()
  if (filter === 'sepia') return new filters.Sepia()
  if (filter === 'contrast') return new filters.Contrast({ contrast: 0.16 })
  return new filters.Brightness({ brightness: 0.14 })
}

export function canvasEffectsCss(filter: ImageFilter, intensity: number, adjustments: CanvasAdjustments) {
  const effects = []
  const amount = clampFilterIntensity(intensity) / 100
  if (filter === 'grayscale') effects.push(`grayscale(${amount})`)
  if (filter === 'sepia') effects.push(`sepia(${0.82 * amount})`)
  if (filter === 'brightness') effects.push(`brightness(${1 + 0.32 * amount})`)
  if (filter === 'contrast') effects.push(`contrast(${1 + 0.4 * amount})`)
  effects.push(`brightness(${Math.max(0.1, 1 + adjustments.brightness / 100)})`)
  effects.push(`saturate(${Math.max(0, 1 + adjustments.saturation / 100)})`)
  effects.push(`contrast(${Math.max(0.1, 1 + adjustments.contrast / 100)})`)
  if (adjustments.hue) effects.push(`hue-rotate(${adjustments.hue}deg)`)
  if (adjustments.threshold) {
    const threshold = adjustments.threshold / 100
    effects.push(`grayscale(${threshold})`, `contrast(${1 + threshold * 7})`)
  }
  return effects.join(' ')
}

export function normalizeAdjustments(value: unknown): CanvasAdjustments {
  const source = value && typeof value === 'object' ? value as Partial<CanvasAdjustments> : {}
  return {
    brightness: clampAdjustment(source.brightness, -100, 100),
    contrast: clampAdjustment(source.contrast, -100, 100),
    hue: clampAdjustment(source.hue, -180, 180),
    saturation: clampAdjustment(source.saturation, -100, 100),
    threshold: clampAdjustment(source.threshold, 0, 100),
  }
}

function clampAdjustment(value: unknown, minimum: number, maximum: number) {
  const numericValue = typeof value === 'number' && Number.isFinite(value) ? value : 0
  return Math.max(minimum, Math.min(maximum, Math.round(numericValue)))
}

export function adjustmentsAreDefault(adjustments: CanvasAdjustments) {
  return Object.values(adjustments).every((value) => value === 0)
}

export function inferLegacyFilter(object: FabricObject): ImageFilter {
  if (objectMeta(object).postframeName?.toLowerCase().includes('monochrome')) return 'grayscale'
  if (objectMeta(object).postframeName?.toLowerCase().includes('sépia')) return 'sepia'
  if (objectMeta(object).postframeName?.toLowerCase().includes('contraste')) return 'contrast'
  return 'brightness'
}

export async function applyEffectsToDataUrl(source: string, width: number, height: number, filter: ImageFilter, intensity: number, adjustments: CanvasAdjustments) {
  const image = new Image()
  image.src = source
  await image.decode()
  const output = document.createElement('canvas')
  output.width = width
  output.height = height
  const context = output.getContext('2d')
  if (!context) return source
  context.filter = canvasEffectsCss(filter, intensity, adjustments)
  context.drawImage(image, 0, 0, width, height)
  return output.toDataURL('image/png')
}
