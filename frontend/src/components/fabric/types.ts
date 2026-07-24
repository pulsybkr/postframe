import type { ProjectDraft } from '../../lib/projects'

export type ImageFilter = 'none' | 'grayscale' | 'sepia' | 'brightness' | 'contrast'
export type LayerKind = 'image' | 'text' | 'shape' | 'filter'
export type ShapeKind = 'rectangle' | 'circle' | 'triangle' | 'ellipse' | 'diamond' | 'line'
export type TextPreset = 'body' | 'title' | 'subtitle' | 'outline'

export type CanvasAdjustments = {
  brightness: number
  saturation: number
  contrast: number
  threshold: number
  hue: number
}

export type CanvasLayer = {
  id: string
  kind: LayerKind
  name: string
}

export type SelectedLayer = CanvasLayer & {
  fill?: string
  fontFamily?: string
  fontSize?: number
  fontWeight?: string
  fontStyle?: string
  underline?: boolean
  textAlign?: string
  lineHeight?: number
  charSpacing?: number
  opacity?: number
  angle?: number
  stroke?: string
  strokeWidth?: number
}

export type TextStyle = {
  fontFamily?: string
  fontSize?: number
  fill?: string
  fontWeight?: string
  fontStyle?: string
  underline?: boolean
  textAlign?: string
  lineHeight?: number
  charSpacing?: number
  opacity?: number
  stroke?: string
  strokeWidth?: number
}

export type FabricCanvasHandle = {
  addImage: (file: File) => Promise<void>
  addShape: (shape?: ShapeKind) => void
  addText: (preset?: TextPreset) => void
  applyTextPreset: (preset: TextPreset) => void
  exportPng: () => Promise<string | null>
  getLayers: () => CanvasLayer[]
  reorderLayer: (id: string, targetDisplayIndex: number) => void
  removeLayer: (id: string) => void
  removeActiveLayer: () => void
  selectLayer: (id: string) => void
  setActiveFill: (color: string) => void
  setActiveTextStyle: (style: TextStyle) => void
  setActiveObjectStyle: (style: { opacity?: number; angle?: number }) => void
  setBackground: (color: string) => void
  setFilter: (filter: ImageFilter) => void
  setGlobalFilter: (filter: ImageFilter, intensity?: number) => void
  setAdjustments: (adjustments: CanvasAdjustments) => void
  cropActiveImage: () => void
  containActiveImage: () => void
  centerActiveImage: () => void
  scaleActiveImage: (factor: number) => void
  setFormat: (format: ProjectDraft['format']) => void
}

export type FabricCanvasProps = {
  onChange: (content: Record<string, unknown>, background: string | undefined) => void
  onAdjustmentsChange: (adjustments: CanvasAdjustments) => void
  onGlobalFilterChange: (filter: ImageFilter, intensity: number) => void
  onLayersChange: (layers: CanvasLayer[]) => void
  onSelectionChange: (selection: SelectedLayer | null) => void
  project: ProjectDraft
}

export const defaultCanvasAdjustments: CanvasAdjustments = {
  brightness: 0,
  contrast: 0,
  hue: 0,
  saturation: 0,
  threshold: 0,
}
