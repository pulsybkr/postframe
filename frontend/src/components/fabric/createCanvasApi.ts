import { FabricImage, IText, Rect, type Canvas } from 'fabric'
import type { Dispatch, RefObject, SetStateAction } from 'react'
import { adjustmentsAreDefault, applyEffectsToDataUrl, clampFilterIntensity, createFilter, normalizeAdjustments } from './effects'
import { createPresetText, createShape, fitImageToCanvas, nameObject, objectMeta, readFileAsDataUrl, shapeLabel, textPresetStyle, toLayer } from './objectHelpers'
import type { CanvasAdjustments, FabricCanvasHandle, ImageFilter } from './types'

const maximumInsertedImageSize = 2 * 1024 * 1024

type CanvasApiOptions = {
  adjustmentsRef: RefObject<CanvasAdjustments>
  canvasRef: RefObject<Canvas | null>
  emitChange: () => void
  emitSelection: () => void
  globalFilterIntensity: number
  globalFilterValue: ImageFilter
  onAdjustmentsChange: (adjustments: CanvasAdjustments) => void
  onGlobalFilterChange: (filter: ImageFilter, intensity: number) => void
  setAdjustments: Dispatch<SetStateAction<CanvasAdjustments>>
  setGlobalFilterIntensity: Dispatch<SetStateAction<number>>
  setGlobalFilterValue: Dispatch<SetStateAction<ImageFilter>>
}

export function createCanvasApi(options: CanvasApiOptions): FabricCanvasHandle {
  const {
    adjustmentsRef,
    canvasRef,
    emitChange,
    emitSelection,
    globalFilterIntensity,
    globalFilterValue,
    onAdjustmentsChange,
    onGlobalFilterChange,
    setAdjustments,
    setGlobalFilterIntensity,
    setGlobalFilterValue,
  } = options

  const renderChange = (canvas: Canvas) => {
    canvas.requestRenderAll()
    emitChange()
  }

  const activeImage = (message: string) => {
    const canvas = canvasRef.current
    const image = canvas?.getActiveObject()
    if (!canvas || !(image instanceof FabricImage)) throw new Error(message)
    return { canvas, image }
  }

  return {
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
      renderChange(canvas)
    },
    addShape(shapeKind = 'rectangle') {
      const canvas = canvasRef.current
      if (!canvas) return
      const size = canvas.width! * 0.18
      const shape = createShape(shapeKind, { fill: '#e76b4d', height: size, left: canvas.width! * 0.41, top: canvas.height! * 0.41, width: size })
      nameObject(shape, 'shape', shapeLabel(shapeKind))
      canvas.add(shape)
      canvas.setActiveObject(shape)
      renderChange(canvas)
    },
    addText(preset = 'body') {
      const canvas = canvasRef.current
      if (!canvas) return
      const text = createPresetText(canvas, preset)
      nameObject(text, 'text', 'Texte')
      canvas.add(text)
      canvas.setActiveObject(text)
      renderChange(canvas)
    },
    applyTextPreset(preset) {
      const canvas = canvasRef.current
      const active = canvas?.getActiveObject()
      if (!canvas || !(active instanceof IText)) throw new Error('Sélectionnez un calque de texte.')
      active.set(textPresetStyle(canvas, preset))
      active.setCoords()
      renderChange(canvas)
    },
    async exportPng() {
      const canvas = canvasRef.current
      if (!canvas) return null
      const source = canvas.toDataURL({ format: 'png', multiplier: 1 })
      if (globalFilterValue === 'none' && adjustmentsAreDefault(adjustmentsRef.current)) return source
      return applyEffectsToDataUrl(source, canvas.width!, canvas.height!, globalFilterValue, globalFilterIntensity, adjustmentsRef.current)
    },
    getLayers: () => canvasRef.current?.getObjects().map(toLayer).reverse() ?? [],
    reorderLayer(id, targetDisplayIndex) {
      const canvas = canvasRef.current
      const object = canvas?.getObjects().find((item) => objectMeta(item).postframeId === id)
      if (!canvas || !object) return
      canvas.moveObjectTo(object, Math.max(0, canvas.getObjects().length - 1 - targetDisplayIndex))
      renderChange(canvas)
    },
    removeLayer(id) {
      const canvas = canvasRef.current
      const object = canvas?.getObjects().find((item) => objectMeta(item).postframeId === id)
      if (!canvas || !object || objectMeta(object).postframeKind === 'filter') return
      canvas.remove(object)
      canvas.discardActiveObject()
      renderChange(canvas)
    },
    removeActiveLayer() {
      const canvas = canvasRef.current
      const active = canvas?.getActiveObject()
      if (!canvas || !active) throw new Error('Sélectionnez un calque à supprimer.')
      canvas.remove(active)
      canvas.discardActiveObject()
      renderChange(canvas)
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
      renderChange(canvas)
    },
    setActiveTextStyle(style) {
      const canvas = canvasRef.current
      const active = canvas?.getActiveObject()
      if (!canvas || !(active instanceof IText)) throw new Error('Sélectionnez un calque de texte.')
      active.set(style)
      renderChange(canvas)
    },
    setActiveObjectStyle(style) {
      const canvas = canvasRef.current
      const active = canvas?.getActiveObject()
      if (!canvas || !active) throw new Error('Sélectionnez un calque à modifier.')
      active.set(style)
      active.setCoords()
      renderChange(canvas)
    },
    setBackground(color) {
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.backgroundColor = color
      renderChange(canvas)
    },
    setFilter(filter) {
      const { canvas, image } = activeImage('Sélectionnez une image sur le canevas pour appliquer un filtre.')
      image.filters = filter === 'none' ? [] : [createFilter(filter)]
      image.applyFilters()
      renderChange(canvas)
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
      onGlobalFilterChange(filter, intensity)
      renderChange(canvas)
    },
    setAdjustments(requestedAdjustments) {
      const nextAdjustments = normalizeAdjustments(requestedAdjustments)
      adjustmentsRef.current = nextAdjustments
      setAdjustments(nextAdjustments)
      onAdjustmentsChange(nextAdjustments)
      canvasRef.current?.requestRenderAll()
      emitChange()
    },
    cropActiveImage() {
      const { canvas, image } = activeImage('Sélectionnez une image à recadrer.')
      fitImageToCanvas(canvas, image)
      renderChange(canvas)
    },
    containActiveImage() {
      const { canvas, image } = activeImage('Sélectionnez une image à ajuster.')
      fitImageToCanvas(canvas, image, 1, 'contain')
      renderChange(canvas)
    },
    centerActiveImage() {
      const { canvas, image } = activeImage('Sélectionnez une image à recentrer.')
      image.set({ left: canvas.width! / 2, originX: 'center', originY: 'center', top: canvas.height! / 2 })
      image.setCoords()
      renderChange(canvas)
    },
    scaleActiveImage(factor) {
      const { canvas, image } = activeImage('Sélectionnez une image à redimensionner.')
      const center = image.getCenterPoint()
      image.scale(Math.min(12, Math.max(0.05, (image.scaleX ?? 1) * factor)))
      image.setPositionByOrigin(center, 'center', 'center')
      image.setCoords()
      renderChange(canvas)
    },
    setFormat(format) {
      const canvas = canvasRef.current
      if (!canvas) return
      canvas.setDimensions({ height: format.height, width: format.width })
      const filter = canvas.getObjects().find((item) => objectMeta(item).postframeKind === 'filter')
      if (filter) syncFilterLayer(canvas, filter)
      renderChange(canvas)
    },
  }
}

export function syncFilterLayer(canvas: Canvas, layer: import('fabric').FabricObject) {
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
