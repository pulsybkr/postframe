import { Canvas, Circle, FabricImage, IText, Rect, Triangle, filters, type FabricObject } from 'fabric'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react'
import type { ProjectDraft } from '../lib/projects'

export type ImageFilter = 'none' | 'grayscale' | 'sepia' | 'brightness'
export type LayerKind = 'image' | 'text' | 'shape' | 'filter'
export type ShapeKind = 'rectangle' | 'circle' | 'triangle'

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
}

export type FabricCanvasHandle = {
  addImage: (file: File) => Promise<void>
  addShape: (shape?: ShapeKind) => void
  addText: () => void
  exportPng: () => string | null
  getLayers: () => CanvasLayer[]
  moveActiveLayer: (direction: 'forward' | 'backward') => void
  reorderLayer: (id: string, targetDisplayIndex: number) => void
  removeActiveLayer: () => void
  selectLayer: (id: string) => void
  setActiveFill: (color: string) => void
  setActiveTextStyle: (style: { fontFamily?: string; fontSize?: number; fill?: string; fontWeight?: string; fontStyle?: string; underline?: boolean; textAlign?: string; lineHeight?: number; charSpacing?: number }) => void
  setBackground: (color: string) => void
  setFilter: (filter: ImageFilter) => void
  setGlobalFilter: (filter: ImageFilter) => void
  cropActiveImage: () => void
  setFormat: (format: ProjectDraft['format']) => void
}

type FabricCanvasProps = {
  onChange: (content: Record<string, unknown>, background: string | undefined) => void
  onLayersChange: (layers: CanvasLayer[]) => void
  onSelectionChange: (selection: SelectedLayer | null) => void
  project: ProjectDraft
}

const maximumInsertedImageSize = 2 * 1024 * 1024

export const FabricCanvas = forwardRef<FabricCanvasHandle, FabricCanvasProps>(function FabricCanvas({ onChange, onLayersChange, onSelectionChange, project }, ref) {
  const canvasElementRef = useRef<HTMLCanvasElement>(null)
  const canvasRef = useRef<Canvas | null>(null)
  const isHydratingRef = useRef(true)
  const onChangeRef = useRef(onChange)
  const onLayersChangeRef = useRef(onLayersChange)
  const onSelectionChangeRef = useRef(onSelectionChange)
  const projectRef = useRef(project)
  onChangeRef.current = onChange
  onLayersChangeRef.current = onLayersChange
  onSelectionChangeRef.current = onSelectionChange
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
    onChangeRef.current({ fabric: canvas.toJSON() } as Record<string, unknown>, typeof canvas.backgroundColor === 'string' ? canvas.backgroundColor : undefined)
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
      fitImageToCanvas(canvas, image, 0.72)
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
      const shape = shapeKind === 'circle' ? new Circle({ ...options, radius: size / 2 }) : shapeKind === 'triangle' ? new Triangle({ ...options }) : new Rect({ ...options, rx: 18, ry: 18 })
      nameObject(shape, 'shape', shapeKind === 'circle' ? 'Cercle' : shapeKind === 'triangle' ? 'Triangle' : 'Rectangle')
      canvas.add(shape)
      canvas.setActiveObject(shape)
      canvas.requestRenderAll()
      emitChange()
    },
    addText() {
      const canvas = canvasRef.current
      if (!canvas) return
      const text = new IText('Double-cliquez pour écrire', { fill: '#1f1d1b', fontFamily: 'Arial', fontSize: Math.max(32, Math.round(canvas.width! / 18)), left: canvas.width! * 0.12, top: canvas.height! * 0.45 })
      nameObject(text, 'text', 'Texte')
      canvas.add(text)
      canvas.setActiveObject(text)
      canvas.requestRenderAll()
      emitChange()
    },
    exportPng() {
      return canvasRef.current?.toDataURL({ format: 'png', multiplier: 1 }) ?? null
    },
    getLayers() {
      return canvasRef.current?.getObjects().map(toLayer).reverse() ?? []
    },
    moveActiveLayer(direction) {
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
    setGlobalFilter(filter) {
      const canvas = canvasRef.current
      if (!canvas) return
      const existing = canvas.getObjects().find((item) => objectMeta(item).postframeKind === 'filter')
      if (filter === 'none') {
        if (existing) canvas.remove(existing)
      } else {
        const overlay = existing ?? new Rect({ evented: false, excludeFromExport: false, height: canvas.height!, left: 0, selectable: false, top: 0, width: canvas.width! })
        overlay.set({ fill: globalFilterFill(filter), globalCompositeOperation: filter === 'brightness' ? 'screen' : 'multiply', opacity: filter === 'brightness' ? 0.16 : 0.24 })
        nameObject(overlay, 'filter', filter === 'grayscale' ? 'Filtre monochrome' : filter === 'sepia' ? 'Filtre sépia' : 'Filtre lumière')
        if (!existing) canvas.add(overlay)
        canvas.bringObjectToFront(overlay)
      }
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
    setFormat(format) {
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.setDimensions({ height: format.height, width: format.width })
      const filter = canvas.getObjects().find((item) => objectMeta(item).postframeKind === 'filter')
      filter?.set({ height: format.height, width: format.width })
      canvas.requestRenderAll()
      emitChange()
    },
  }), [emitChange, emitSelection])

  return <div className="editor-fabric-canvas"><canvas ref={canvasElementRef} /></div>
})

function objectMeta(object: FabricObject) {
  return object as FabricObject & { postframeId?: string; postframeKind?: LayerKind; postframeName?: string }
}

function nameObject(object: FabricObject, kind: LayerKind, name: string) {
  const meta = objectMeta(object)
  meta.postframeId ??= crypto.randomUUID()
  meta.postframeKind = kind
  meta.postframeName = name
}

function ensureObjectMetadata(canvas: Canvas) {
  canvas.getObjects().forEach((object) => {
    const inferredFilter = object instanceof Rect && object.evented === false && object.selectable === false && Boolean(object.globalCompositeOperation)
    const kind: LayerKind = objectMeta(object).postframeKind ?? (inferredFilter ? 'filter' : object instanceof FabricImage ? 'image' : object instanceof IText ? 'text' : 'shape')
    nameObject(object, kind, kind === 'image' ? 'Image' : kind === 'text' ? 'Texte' : kind === 'filter' ? 'Filtre global' : 'Forme')
  })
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
  }
}

function fitImageToCanvas(canvas: Canvas, image: FabricImage, margin = 1) {
  const scale = Math.max((canvas.width! * margin) / image.width!, (canvas.height! * margin) / image.height!)
  image.set({ left: (canvas.width! - image.width! * scale) / 2, scaleX: scale, scaleY: scale, top: (canvas.height! - image.height! * scale) / 2 })
}

function globalFilterFill(filter: Exclude<ImageFilter, 'none'>) {
  if (filter === 'sepia') return '#a7652b'
  if (filter === 'brightness') return '#fff1d6'
  return '#7a7a7a'
}

function createFilter(filter: Exclude<ImageFilter, 'none'>) {
  if (filter === 'grayscale') return new filters.Grayscale()
  if (filter === 'sepia') return new filters.Sepia()
  return new filters.Brightness({ brightness: 0.14 })
}

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('image-unreadable'))
    reader.readAsDataURL(file)
  })
}
