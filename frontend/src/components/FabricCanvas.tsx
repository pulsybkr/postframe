import { Canvas, Circle, Ellipse, FabricImage, IText, Line, Rect, Triangle, filters, type FabricObject } from 'fabric'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { ProjectDraft } from '../lib/projects'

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
  setActiveTextStyle: (style: { fontFamily?: string; fontSize?: number; fill?: string; fontWeight?: string; fontStyle?: string; underline?: boolean; textAlign?: string; lineHeight?: number; charSpacing?: number; opacity?: number; stroke?: string; strokeWidth?: number }) => void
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

type FabricCanvasProps = {
  onChange: (content: Record<string, unknown>, background: string | undefined) => void
  onAdjustmentsChange: (adjustments: CanvasAdjustments) => void
  onGlobalFilterChange: (filter: ImageFilter, intensity: number) => void
  onLayersChange: (layers: CanvasLayer[]) => void
  onSelectionChange: (selection: SelectedLayer | null) => void
  project: ProjectDraft
}

const maximumInsertedImageSize = 2 * 1024 * 1024
const defaultCanvasAdjustments: CanvasAdjustments = {
  brightness: 0,
  contrast: 0,
  hue: 0,
  saturation: 0,
  threshold: 0,
}

const selectionControlStyle = {
  borderColor: '#d85a3c',
  borderScaleFactor: 2.5,
  cornerColor: '#fff7f2',
  cornerSize: 26,
  cornerStrokeColor: '#d85a3c',
  padding: 12,
  transparentCorners: false,
  touchCornerSize: 40,
}

export const FabricCanvas = forwardRef<FabricCanvasHandle, FabricCanvasProps>(function FabricCanvas({ onAdjustmentsChange, onChange, onGlobalFilterChange, onLayersChange, onSelectionChange, project }, ref) {
  const canvasElementRef = useRef<HTMLCanvasElement>(null)
  const canvasRef = useRef<Canvas | null>(null)
  const isHydratingRef = useRef(true)
  const onChangeRef = useRef(onChange)
  const onLayersChangeRef = useRef(onLayersChange)
  const onSelectionChangeRef = useRef(onSelectionChange)
  const onGlobalFilterChangeRef = useRef(onGlobalFilterChange)
  const onAdjustmentsChangeRef = useRef(onAdjustmentsChange)
  const projectRef = useRef(project)
  const [globalFilterValue, setGlobalFilterValue] = useState<ImageFilter>('none')
  const [globalFilterIntensity, setGlobalFilterIntensity] = useState(100)
  const [adjustments, setAdjustments] = useState<CanvasAdjustments>(defaultCanvasAdjustments)
  const adjustmentsRef = useRef<CanvasAdjustments>(defaultCanvasAdjustments)
  onChangeRef.current = onChange
  onLayersChangeRef.current = onLayersChange
  onSelectionChangeRef.current = onSelectionChange
  onGlobalFilterChangeRef.current = onGlobalFilterChange
  onAdjustmentsChangeRef.current = onAdjustmentsChange
  projectRef.current = project

  const emitLayers = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    onLayersChangeRef.current(canvas.getObjects().map(toLayer).reverse())
  }, [])

  const emitSelection = useCallback(() => {
    const canvas = canvasRef.current
    const selected = canvas?.getActiveObject()
    onSelectionChangeRef.current(selected ? toSelectedLayer(selected) : null)
  }, [])

  const emitChange = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas || isHydratingRef.current) return
    onChangeRef.current(
      {
        adjustments: adjustmentsRef.current,
        fabric: canvas.toObject(['postframeId', 'postframeKind', 'postframeName', 'postframeFilter', 'postframeFilterIntensity']),
      } as Record<string, unknown>,
      typeof canvas.backgroundColor === 'string' ? canvas.backgroundColor : undefined,
    )
    emitLayers()
    emitSelection()
  }, [emitLayers, emitSelection])

  useEffect(() => {
    const element = canvasElementRef.current
    if (!element) return
    const initialProject = projectRef.current
    const fallbackBackground = initialProject.image ? 'transparent' : '#ffffff'
    const canvas = new Canvas(element, {
      backgroundColor: initialProject.background ?? fallbackBackground,
      height: initialProject.format.height,
      preserveObjectStacking: true,
      selectionBorderColor: '#d85a3c',
      selectionColor: 'rgba(216, 90, 60, 0.12)',
      selectionLineWidth: 2,
      width: initialProject.format.width,
    })
    canvasRef.current = canvas

    const registerChanges = () => emitChange()
    canvas.on('object:added', registerChanges)
    canvas.on('object:modified', registerChanges)
    canvas.on('object:removed', registerChanges)
    canvas.on('text:changed', registerChanges)
    canvas.on('selection:created', emitSelection)
    canvas.on('selection:updated', emitSelection)
    canvas.on('selection:cleared', emitSelection)

    async function hydrate() {
      const savedAdjustments = normalizeAdjustments(initialProject.content?.adjustments)
      adjustmentsRef.current = savedAdjustments
      setAdjustments(savedAdjustments)
      onAdjustmentsChangeRef.current(savedAdjustments)
      const savedCanvas = initialProject.content?.fabric
      if (savedCanvas && typeof savedCanvas === 'object') {
        await canvas.loadFromJSON(savedCanvas)
      } else if (initialProject.image) {
        const image = await FabricImage.fromURL(initialProject.image.url, { crossOrigin: 'anonymous' })
        fitImageToCanvas(canvas, image)
        nameObject(image, 'image', initialProject.image.name)
        canvas.add(image)
      }

      // The database value is authoritative. Applying it after Fabric hydration prevents a
      // missing background in older canvas JSON from falling back to the dark workspace.
      canvas.backgroundColor = initialProject.background ?? (typeof canvas.backgroundColor === 'string' ? canvas.backgroundColor : fallbackBackground)
      ensureObjectMetadata(canvas)
      const savedFilter = canvas.getObjects().find((object) => objectMeta(object).postframeKind === 'filter')
      if (savedFilter) {
        const filterValue = objectMeta(savedFilter).postframeFilter ?? inferLegacyFilter(savedFilter)
        const filterIntensity = clampFilterIntensity(objectMeta(savedFilter).postframeFilterIntensity ?? 100)
        objectMeta(savedFilter).postframeFilter = filterValue
        objectMeta(savedFilter).postframeFilterIntensity = filterIntensity
        syncFilterLayer(canvas, savedFilter)
        setGlobalFilterValue(filterValue)
        setGlobalFilterIntensity(filterIntensity)
        onGlobalFilterChangeRef.current(filterValue, filterIntensity)
      } else {
        onGlobalFilterChangeRef.current('none', 100)
      }
      isHydratingRef.current = false
      canvas.requestRenderAll()
      emitLayers()
      emitSelection()
    }

    void hydrate().catch(() => {
      isHydratingRef.current = false
      canvas.backgroundColor = initialProject.background ?? fallbackBackground
      canvas.requestRenderAll()
      emitLayers()
      emitSelection()
    })

    return () => {
      canvas.off('object:added', registerChanges)
      canvas.off('object:modified', registerChanges)
      canvas.off('object:removed', registerChanges)
      canvas.off('text:changed', registerChanges)
      canvas.off('selection:created', emitSelection)
      canvas.off('selection:updated', emitSelection)
      canvas.off('selection:cleared', emitSelection)
      canvas.dispose()
      canvasRef.current = null
    }
  }, [emitChange, emitLayers, emitSelection, project.id])

  useImperativeHandle(ref, () => ({
    async addImage(file) {
      if (file.size > maximumInsertedImageSize) throw new Error('Choisissez une image de 2 Mo maximum pour ce calque.')
      const source = await readFileAsDataUrl(file)
      const canvas = canvasRef.current
      if (!canvas) return
      const image = await FabricImage.fromURL(source)
      fitImageToCanvas(canvas, image, 0.82, 'contain')
      nameObject(image, 'image', file.name)
      canvas.add(image)
      canvas.setActiveObject(image)
      canvas.requestRenderAll()
      emitChange()
    },
    addShape(shapeKind = 'rectangle') {
      const canvas = canvasRef.current
      if (!canvas) return
      const size = canvas.width! * 0.18
      const options = { fill: '#e76b4d', height: size, left: canvas.width! * 0.41, top: canvas.height! * 0.41, width: size }
      const shape = createShape(shapeKind, options)
      nameObject(shape, 'shape', shapeLabel(shapeKind))
      canvas.add(shape)
      canvas.setActiveObject(shape)
      canvas.requestRenderAll()
      emitChange()
    },
    addText(preset = 'body') {
      const canvas = canvasRef.current
      if (!canvas) return
      const text = createPresetText(canvas, preset)
      nameObject(text, 'text', 'Texte')
      canvas.add(text)
      canvas.setActiveObject(text)
      canvas.requestRenderAll()
      emitChange()
    },
    applyTextPreset(preset) {
      const canvas = canvasRef.current
      const active = canvas?.getActiveObject()
      if (!canvas || !(active instanceof IText)) throw new Error('Sélectionnez un calque de texte.')
      active.set(textPresetStyle(canvas, preset))
      active.setCoords()
      canvas.requestRenderAll()
      emitChange()
    },
    async exportPng() {
      const canvas = canvasRef.current
      if (!canvas) return null
      const source = canvas.toDataURL({ format: 'png', multiplier: 1 })
      if (globalFilterValue === 'none' && adjustmentsAreDefault(adjustmentsRef.current)) return source
      return applyEffectsToDataUrl(source, canvas.width!, canvas.height!, globalFilterValue, globalFilterIntensity, adjustmentsRef.current)
    },
    getLayers() {
      return canvasRef.current?.getObjects().map(toLayer).reverse() ?? []
    },
    moveActiveLayer(direction: 'forward' | 'backward') {
      const canvas = canvasRef.current
      const active = canvas?.getActiveObject()
      if (!canvas || !active) throw new Error('Sélectionnez un calque à déplacer.')
      if (direction === 'forward') canvas.bringObjectForward(active)
      else canvas.sendObjectBackwards(active)
      canvas.requestRenderAll()
      emitChange()
    },
    reorderLayer(id, targetDisplayIndex) {
      const canvas = canvasRef.current
      const object = canvas?.getObjects().find((item) => objectMeta(item).postframeId === id)
      if (!canvas || !object) return
      canvas.moveObjectTo(object, Math.max(0, canvas.getObjects().length - 1 - targetDisplayIndex))
      canvas.requestRenderAll()
      emitChange()
    },
    removeLayer(id) {
      const canvas = canvasRef.current
      const object = canvas?.getObjects().find((item) => objectMeta(item).postframeId === id)
      if (!canvas || !object || objectMeta(object).postframeKind === 'filter') return
      canvas.remove(object)
      canvas.discardActiveObject()
      canvas.requestRenderAll()
      emitChange()
    },
    removeActiveLayer() {
      const canvas = canvasRef.current
      const active = canvas?.getActiveObject()
      if (!canvas || !active) throw new Error('Sélectionnez un calque à supprimer.')
      canvas.remove(active)
      canvas.discardActiveObject()
      canvas.requestRenderAll()
      emitChange()
    },
    selectLayer(id) {
      const canvas = canvasRef.current
      const object = canvas?.getObjects().find((item) => objectMeta(item).postframeId === id)
      if (!canvas || !object) return
      canvas.setActiveObject(object)
      canvas.requestRenderAll()
      emitSelection()
    },
    setActiveFill(color) {
      const canvas = canvasRef.current
      const active = canvas?.getActiveObject()
      if (!canvas || !active || active instanceof FabricImage) throw new Error('Sélectionnez un texte ou une forme.')
      active.set({ fill: color })
      canvas.requestRenderAll()
      emitChange()
    },
    setActiveTextStyle(style) {
      const canvas = canvasRef.current
      const active = canvas?.getActiveObject()
      if (!canvas || !(active instanceof IText)) throw new Error('Sélectionnez un calque de texte.')
      active.set(style)
      canvas.requestRenderAll()
      emitChange()
    },
    setBackground(color) {
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.backgroundColor = color
      canvas.requestRenderAll()
      emitChange()
    },
    setFilter(filter) {
      const canvas = canvasRef.current
      const image = canvas?.getActiveObject()
      if (!canvas || !(image instanceof FabricImage)) throw new Error('Sélectionnez une image sur le canevas pour appliquer un filtre.')
      image.filters = filter === 'none' ? [] : [createFilter(filter)]
      image.applyFilters()
      canvas.requestRenderAll()
      emitChange()
    },
    setGlobalFilter(filter, requestedIntensity = globalFilterIntensity) {
      const canvas = canvasRef.current
      if (!canvas) return
      const intensity = clampFilterIntensity(requestedIntensity)
      const existing = canvas.getObjects().find((item) => objectMeta(item).postframeKind === 'filter')
      if (filter === 'none') {
        if (existing) canvas.remove(existing)
      } else {
        const overlay = existing ?? new Rect()
        syncFilterLayer(canvas, overlay)
        objectMeta(overlay).postframeFilter = filter
        objectMeta(overlay).postframeFilterIntensity = intensity
        nameObject(overlay, 'filter', filter === 'grayscale' ? 'Filtre monochrome' : filter === 'sepia' ? 'Filtre sépia' : filter === 'contrast' ? 'Filtre contraste' : 'Filtre lumière')
        if (!existing) canvas.add(overlay)
        canvas.bringObjectToFront(overlay)
      }
      setGlobalFilterValue(filter)
      setGlobalFilterIntensity(intensity)
      onGlobalFilterChangeRef.current(filter, intensity)
      canvas.requestRenderAll()
      emitChange()
    },
    setAdjustments(requestedAdjustments) {
      const nextAdjustments = normalizeAdjustments(requestedAdjustments)
      adjustmentsRef.current = nextAdjustments
      setAdjustments(nextAdjustments)
      onAdjustmentsChangeRef.current(nextAdjustments)
      canvasRef.current?.requestRenderAll()
      emitChange()
    },
    setActiveObjectStyle(style) {
      const canvas = canvasRef.current
      const active = canvas?.getActiveObject()
      if (!canvas || !active) throw new Error('Sélectionnez un calque à modifier.')
      active.set(style)
      active.setCoords()
      canvas.requestRenderAll()
      emitChange()
    },
    cropActiveImage() {
      const canvas = canvasRef.current
      const image = canvas?.getActiveObject()
      if (!canvas || !(image instanceof FabricImage)) throw new Error('Sélectionnez une image à recadrer.')
      fitImageToCanvas(canvas, image)
      canvas.requestRenderAll()
      emitChange()
    },
    containActiveImage() {
      const canvas = canvasRef.current
      const image = canvas?.getActiveObject()
      if (!canvas || !(image instanceof FabricImage)) throw new Error('Sélectionnez une image à ajuster.')
      fitImageToCanvas(canvas, image, 1, 'contain')
      canvas.requestRenderAll()
      emitChange()
    },
    centerActiveImage() {
      const canvas = canvasRef.current
      const image = canvas?.getActiveObject()
      if (!canvas || !(image instanceof FabricImage)) throw new Error('Sélectionnez une image à recentrer.')
      image.set({
        left: canvas.width! / 2,
        originX: 'center',
        originY: 'center',
        top: canvas.height! / 2,
      })
      image.setCoords()
      canvas.requestRenderAll()
      emitChange()
    },
    scaleActiveImage(factor) {
      const canvas = canvasRef.current
      const image = canvas?.getActiveObject()
      if (!canvas || !(image instanceof FabricImage)) throw new Error('Sélectionnez une image à redimensionner.')
      const center = image.getCenterPoint()
      const nextScale = Math.min(12, Math.max(0.05, (image.scaleX ?? 1) * factor))
      image.scale(nextScale)
      image.setPositionByOrigin(center, 'center', 'center')
      image.setCoords()
      canvas.requestRenderAll()
      emitChange()
    },
    setFormat(format) {
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.setDimensions({ height: format.height, width: format.width })
      const filter = canvas.getObjects().find((item) => objectMeta(item).postframeKind === 'filter')
      if (filter) syncFilterLayer(canvas, filter)
      canvas.requestRenderAll()
      emitChange()
    },
  }), [emitChange, emitSelection, globalFilterIntensity, globalFilterValue])

  return <div className="editor-fabric-canvas" style={{ filter: canvasEffectsCss(globalFilterValue, globalFilterIntensity, adjustments) }}><canvas ref={canvasElementRef} /></div>
})

function objectMeta(object: FabricObject) {
  return object as FabricObject & { postframeFilter?: ImageFilter; postframeFilterIntensity?: number; postframeId?: string; postframeKind?: LayerKind; postframeName?: string }
}

function nameObject(object: FabricObject, kind: LayerKind, name: string) {
  const meta = objectMeta(object)
  meta.postframeId ??= crypto.randomUUID()
  meta.postframeKind = kind
  meta.postframeName = name
  applyAccessibleControls(object)
}

function ensureObjectMetadata(canvas: Canvas) {
  canvas.getObjects().forEach((object) => {
    const inferredFilter = object instanceof Rect && object.evented === false && object.selectable === false && Boolean(object.globalCompositeOperation)
    const kind: LayerKind = objectMeta(object).postframeKind ?? (inferredFilter ? 'filter' : object instanceof FabricImage ? 'image' : object instanceof IText ? 'text' : 'shape')
    nameObject(object, kind, kind === 'image' ? 'Image' : kind === 'text' ? 'Texte' : kind === 'filter' ? 'Filtre global' : 'Forme')
  })
}

function applyAccessibleControls(object: FabricObject) {
  if (objectMeta(object).postframeKind === 'filter') return
  object.set(selectionControlStyle)
}

function toLayer(object: FabricObject): CanvasLayer {
  const meta = objectMeta(object)
  const kind: LayerKind = meta.postframeKind ?? (object instanceof FabricImage ? 'image' : object instanceof IText ? 'text' : 'shape')
  const fallback = kind === 'image' ? 'Image' : kind === 'text' ? 'Texte' : kind === 'filter' ? 'Filtre' : 'Forme'
  const readableName = object instanceof IText && object.text?.trim()
    ? object.text.trim().replace(/\s+/g, ' ').slice(0, 28)
    : meta.postframeName ?? fallback
  return { id: meta.postframeId ?? crypto.randomUUID(), kind, name: readableName }
}

function toSelectedLayer(object: FabricObject): SelectedLayer {
  const layer = toLayer(object)
  return {
    ...layer,
    fill: typeof object.fill === 'string' ? object.fill : undefined,
    fontFamily: object instanceof IText ? object.fontFamily : undefined,
    fontSize: object instanceof IText && typeof object.fontSize === 'number' ? object.fontSize : undefined,
    fontWeight: object instanceof IText ? String(object.fontWeight ?? 'normal') : undefined,
    fontStyle: object instanceof IText ? object.fontStyle : undefined,
    underline: object instanceof IText ? object.underline : undefined,
    textAlign: object instanceof IText ? object.textAlign : undefined,
    lineHeight: object instanceof IText ? object.lineHeight : undefined,
    charSpacing: object instanceof IText ? object.charSpacing : undefined,
    opacity: object.opacity,
    angle: object.angle,
    stroke: typeof object.stroke === 'string' ? object.stroke : undefined,
    strokeWidth: object.strokeWidth,
  }
}

function fitImageToCanvas(canvas: Canvas, image: FabricImage, margin = 1, mode: 'cover' | 'contain' = 'cover') {
  const element = image.getElement()
  const sourceWidth = image.width || ('naturalWidth' in element ? element.naturalWidth : element.width)
  const sourceHeight = image.height || ('naturalHeight' in element ? element.naturalHeight : element.height)
  const scaleX = (canvas.width! * margin) / sourceWidth
  const scaleY = (canvas.height! * margin) / sourceHeight
  const scale = mode === 'cover' ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY)
  image.set({
    left: canvas.width! / 2,
    originX: 'center',
    originY: 'center',
    scaleX: scale,
    scaleY: scale,
    top: canvas.height! / 2,
  })
  image.setCoords()
}

function createPresetText(canvas: Canvas, preset: TextPreset) {
  const { text, ...style } = textPresetDefinition(canvas, preset)
  return new IText(text, {
    ...style,
    left: canvas.width! / 2,
    originX: 'center',
    originY: 'center',
    textAlign: 'center',
    top: canvas.height! / 2,
  })
}

function textPresetStyle(canvas: Canvas, preset: TextPreset) {
  const { text: _text, ...style } = textPresetDefinition(canvas, preset)
  return {
    ...style,
    fontStyle: style.fontStyle ?? 'normal',
    paintFirst: style.paintFirst ?? 'fill',
    stroke: style.stroke,
    strokeWidth: style.strokeWidth ?? 0,
  }
}

function textPresetDefinition(canvas: Canvas, preset: TextPreset) {
  const baseSize = Math.max(32, Math.round(canvas.width! / 18))
  return {
    body: {
      fill: '#1f1d1b',
      fontFamily: 'Arial',
      fontSize: baseSize,
      fontWeight: 'normal',
      text: 'Double-cliquez pour écrire',
    },
    title: {
      fill: '#1f1d1b',
      fontFamily: 'Arial',
      fontSize: Math.round(baseSize * 1.8),
      fontWeight: 'bold',
      text: 'Votre grand titre',
    },
    subtitle: {
      fill: '#e76b4d',
      fontFamily: 'Georgia',
      fontSize: Math.round(baseSize * 1.15),
      fontStyle: 'italic' as const,
      fontWeight: 'normal',
      text: 'Une ligne qui donne le ton',
    },
    outline: {
      fill: '#ffffff',
      fontFamily: 'Impact',
      fontSize: Math.round(baseSize * 1.65),
      fontWeight: 'normal',
      paintFirst: 'stroke' as const,
      stroke: '#1f1d1b',
      strokeWidth: Math.max(2, Math.round(baseSize * 0.08)),
      text: 'TEXTE CONTOUR',
    },
  }[preset]
}

function clampFilterIntensity(intensity: number) {
  return Math.max(0, Math.min(100, Math.round(intensity)))
}

function syncFilterLayer(canvas: Canvas, layer: FabricObject) {
  layer.set({
    evented: false,
    excludeFromExport: false,
    fill: 'transparent',
    height: canvas.height!,
    left: 0,
    opacity: 0,
    originX: 'left',
    originY: 'top',
    scaleX: 1,
    scaleY: 1,
    selectable: false,
    top: 0,
    width: canvas.width!,
  })
  layer.setCoords()
}

function createFilter(filter: Exclude<ImageFilter, 'none'>) {
  if (filter === 'grayscale') return new filters.Grayscale()
  if (filter === 'sepia') return new filters.Sepia()
  if (filter === 'contrast') return new filters.Contrast({ contrast: 0.16 })
  return new filters.Brightness({ brightness: 0.14 })
}

function globalFilterCss(filter: ImageFilter, intensity = 100) {
  const amount = clampFilterIntensity(intensity) / 100
  if (filter === 'grayscale') return `grayscale(${amount})`
  if (filter === 'sepia') return `sepia(${0.82 * amount})`
  if (filter === 'brightness') return `brightness(${1 + 0.32 * amount})`
  if (filter === 'contrast') return `contrast(${1 + 0.4 * amount})`
  return 'none'
}

function canvasEffectsCss(filter: ImageFilter, intensity: number, adjustments: CanvasAdjustments) {
  const effects = []
  const globalFilter = globalFilterCss(filter, intensity)
  if (globalFilter !== 'none') effects.push(globalFilter)
  effects.push(`brightness(${Math.max(0.1, 1 + adjustments.brightness / 100)})`)
  effects.push(`saturate(${Math.max(0, 1 + adjustments.saturation / 100)})`)
  effects.push(`contrast(${Math.max(0.1, 1 + adjustments.contrast / 100)})`)
  if (adjustments.hue) effects.push(`hue-rotate(${adjustments.hue}deg)`)
  if (adjustments.threshold) {
    const amount = adjustments.threshold / 100
    effects.push(`grayscale(${amount})`)
    effects.push(`contrast(${1 + amount * 7})`)
  }
  return effects.join(' ')
}

function normalizeAdjustments(value: unknown): CanvasAdjustments {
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

function adjustmentsAreDefault(adjustments: CanvasAdjustments) {
  return Object.values(adjustments).every((value) => value === 0)
}

function inferLegacyFilter(object: FabricObject): ImageFilter {
  if (objectMeta(object).postframeName?.toLowerCase().includes('monochrome')) return 'grayscale'
  if (objectMeta(object).postframeName?.toLowerCase().includes('sépia')) return 'sepia'
  if (objectMeta(object).postframeName?.toLowerCase().includes('contraste')) return 'contrast'
  return 'brightness'
}

async function applyEffectsToDataUrl(source: string, width: number, height: number, filter: ImageFilter, intensity: number, adjustments: CanvasAdjustments) {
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

function createShape(shape: ShapeKind, options: { fill: string; height: number; left: number; top: number; width: number }) {
  if (shape === 'circle') return new Circle({ ...options, radius: options.width / 2 })
  if (shape === 'triangle') return new Triangle(options)
  if (shape === 'ellipse') return new Ellipse({ ...options, rx: options.width / 2, ry: options.height / 3 })
  if (shape === 'diamond') return new Rect({ ...options, angle: 45, height: options.height * 0.72, width: options.width * 0.72 })
  if (shape === 'line') return new Line([options.left, options.top, options.left + options.width, options.top], { fill: options.fill, stroke: options.fill, strokeWidth: Math.max(8, options.width / 18) })
  return new Rect({ ...options, rx: 18, ry: 18 })
}

function shapeLabel(shape: ShapeKind) {
  return {
    rectangle: 'Rectangle',
    circle: 'Cercle',
    triangle: 'Triangle',
    ellipse: 'Ellipse',
    diamond: 'Losange',
    line: 'Ligne',
  }[shape]
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('image-unreadable'))
    reader.readAsDataURL(file)
  })
}
