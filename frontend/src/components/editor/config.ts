import type { CanvasAdjustments, ImageFilter, ShapeKind, TextPreset } from '../FabricCanvas'

export type EditorPanel = 'layers' | 'image' | 'text' | 'shapes' | 'settings' | 'format' | 'filter' | null

export const maximumImageSize = 2 * 1024 * 1024
export const fonts = ['Arial', 'Georgia', 'Helvetica', 'Impact', 'Trebuchet MS']
export const shapes: { kind: ShapeKind; label: string }[] = [
  { kind: 'rectangle', label: 'Rectangle' },
  { kind: 'circle', label: 'Cercle' },
  { kind: 'triangle', label: 'Triangle' },
  { kind: 'ellipse', label: 'Ellipse' },
  { kind: 'diamond', label: 'Losange' },
  { kind: 'line', label: 'Ligne' },
]
export const textPresets: { id: TextPreset; label: string; sample: string }[] = [
  { id: 'body', label: 'Texte simple', sample: 'Aa' },
  { id: 'title', label: 'Grand titre', sample: 'Tt' },
  { id: 'subtitle', label: 'Sous-titre', sample: 'It' },
  { id: 'outline', label: 'Contour', sample: 'OUT' },
]
export const filterOptions: { id: ImageFilter; label: string }[] = [
  { id: 'none', label: 'Original' },
  { id: 'grayscale', label: 'Monochrome' },
  { id: 'sepia', label: 'Sépia' },
  { id: 'brightness', label: 'Lumière' },
  { id: 'contrast', label: 'Contraste' },
]
export const adjustmentControls: { key: keyof CanvasAdjustments; label: string; min: number; max: number; unit: string }[] = [
  { key: 'brightness', label: 'Luminosité', min: -100, max: 100, unit: '%' },
  { key: 'saturation', label: 'Saturation', min: -100, max: 100, unit: '%' },
  { key: 'contrast', label: 'Contraste', min: -100, max: 100, unit: '%' },
  { key: 'threshold', label: 'Seuil', min: 0, max: 100, unit: '%' },
  { key: 'hue', label: 'Teinte', min: -180, max: 180, unit: '°' },
]

export function filterPreviewCss(filter: ImageFilter) {
  if (filter === 'grayscale') return 'grayscale(1)'
  if (filter === 'sepia') return 'sepia(0.82)'
  if (filter === 'brightness') return 'brightness(1.32)'
  if (filter === 'contrast') return 'contrast(1.4)'
  return 'none'
}
