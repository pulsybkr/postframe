import { Canvas, FabricImage } from 'fabric'
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { createCanvasApi, syncFilterLayer } from './fabric/createCanvasApi'
import { canvasEffectsCss, clampFilterIntensity, inferLegacyFilter, normalizeAdjustments } from './fabric/effects'
import { ensureObjectMetadata, fitImageToCanvas, nameObject, objectMeta, toLayer, toSelectedLayer } from './fabric/objectHelpers'
import {
  defaultCanvasAdjustments,
  type CanvasAdjustments,
  type FabricCanvasHandle,
  type FabricCanvasProps,
  type ImageFilter,
} from './fabric/types'

export type {
  CanvasAdjustments,
  CanvasLayer,
  FabricCanvasHandle,
  ImageFilter,
  LayerKind,
  SelectedLayer,
  ShapeKind,
  TextPreset,
} from './fabric/types'

export const FabricCanvas = forwardRef<FabricCanvasHandle, FabricCanvasProps>(function FabricCanvas(
  { onAdjustmentsChange, onChange, onGlobalFilterChange, onLayersChange, onSelectionChange, project },
  ref,
) {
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
    if (canvas) onLayersChangeRef.current(canvas.getObjects().map(toLayer).reverse())
  }, [])

  const emitSelection = useCallback(() => {
    const selected = canvasRef.current?.getActiveObject()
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

  useImperativeHandle(ref, () => createCanvasApi({
    adjustmentsRef,
    canvasRef,
    emitChange,
    emitSelection,
    globalFilterIntensity,
    globalFilterValue,
    onAdjustmentsChange: onAdjustmentsChangeRef.current,
    onGlobalFilterChange: onGlobalFilterChangeRef.current,
    setAdjustments,
    setGlobalFilterIntensity,
    setGlobalFilterValue,
  }), [emitChange, emitSelection, globalFilterIntensity, globalFilterValue])

  return (
    <div className="editor-fabric-canvas" style={{ filter: canvasEffectsCss(globalFilterValue, globalFilterIntensity, adjustments) }}>
      <canvas ref={canvasElementRef} />
    </div>
  )
})
