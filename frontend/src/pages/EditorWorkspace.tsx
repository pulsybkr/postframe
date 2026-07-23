import {
  ArrowsIn,
  CaretDown,
  CaretUp,
  Crop,
  Faders,
  Hand,
  ImageSquare,
  Minus,
  Palette,
  Plus,
  Shapes,
  SlidersHorizontal,
  StackSimple,
  TextT,
  Trash,
  X,
} from '@phosphor-icons/react'
import { useEffect, useRef, useState, type DragEvent, type PointerEvent, type WheelEvent } from 'react'
import { toast } from 'react-hot-toast'
import { EditorActionMenu } from '../components/EditorActionMenu'
import {
  FabricCanvas,
  type CanvasAdjustments,
  type CanvasLayer,
  type FabricCanvasHandle,
  type ImageFilter,
  type SelectedLayer,
  type ShapeKind,
  type TextPreset,
} from '../components/FabricCanvas'
import { UnsavedChangesDialog } from '../components/UnsavedChangesDialog'
import { projectFormats, type ProjectDraft } from '../lib/projects'

const maximumImageSize = 2 * 1024 * 1024
const defaultCanvasAdjustments: CanvasAdjustments = {
  brightness: 0,
  contrast: 0,
  hue: 0,
  saturation: 0,
  threshold: 0,
}
const fonts = ['Arial', 'Georgia', 'Helvetica', 'Impact', 'Trebuchet MS']
const shapes: { kind: ShapeKind; label: string }[] = [
  { kind: 'rectangle', label: 'Rectangle' },
  { kind: 'circle', label: 'Cercle' },
  { kind: 'triangle', label: 'Triangle' },
  { kind: 'ellipse', label: 'Ellipse' },
  { kind: 'diamond', label: 'Losange' },
  { kind: 'line', label: 'Ligne' },
]
const textPresets: { id: TextPreset; label: string; sample: string }[] = [
  { id: 'body', label: 'Texte simple', sample: 'Aa' },
  { id: 'title', label: 'Grand titre', sample: 'Tt' },
  { id: 'subtitle', label: 'Sous-titre', sample: 'It' },
  { id: 'outline', label: 'Contour', sample: 'OUT' },
]
const filterOptions: { id: ImageFilter; label: string }[] = [
  { id: 'none', label: 'Original' },
  { id: 'grayscale', label: 'Monochrome' },
  { id: 'sepia', label: 'Sépia' },
  { id: 'brightness', label: 'Lumière' },
  { id: 'contrast', label: 'Contraste' },
]
const adjustmentControls: { key: keyof CanvasAdjustments; label: string; min: number; max: number; unit: string }[] = [
  { key: 'brightness', label: 'Luminosité', min: -100, max: 100, unit: '%' },
  { key: 'saturation', label: 'Saturation', min: -100, max: 100, unit: '%' },
  { key: 'contrast', label: 'Contraste', min: -100, max: 100, unit: '%' },
  { key: 'threshold', label: 'Seuil', min: 0, max: 100, unit: '%' },
  { key: 'hue', label: 'Teinte', min: -180, max: 180, unit: '°' },
]
type Panel = 'layers' | 'image' | 'text' | 'shapes' | 'settings' | 'format' | 'filter' | null

export function EditorWorkspace({
  project,
  onBack,
  onSave,
}: {
  project: ProjectDraft
  onBack: () => void
  onSave: (project: ProjectDraft) => Promise<void>
}) {
  const canvasRef = useRef<FabricCanvasHandle>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const canvasWrapRef = useRef<HTMLDivElement>(null)
  const panStartRef = useRef<{ left: number; top: number; x: number; y: number } | null>(null)
  const projectIdRef = useRef(project.id)
  const [draft, setDraft] = useState(project)
  const [layers, setLayers] = useState<CanvasLayer[]>([])
  const [selectedLayer, setSelectedLayer] = useState<SelectedLayer | null>(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [isExitDialogOpen, setIsExitDialogOpen] = useState(false)
  const [panel, setPanel] = useState<Panel>(null)
  const [zoom, setZoom] = useState(100)
  const [isPanMode, setIsPanMode] = useState(false)
  const [isPanning, setIsPanning] = useState(false)
  const [viewportSize, setViewportSize] = useState({ height: 640, width: 900 })
  const [draggedLayerId, setDraggedLayerId] = useState<string | null>(null)
  const [activeFilter, setActiveFilter] = useState<ImageFilter>('none')
  const [filterIntensity, setFilterIntensity] = useState(100)
  const [adjustments, setAdjustments] = useState<CanvasAdjustments>(defaultCanvasAdjustments)

  useEffect(() => {
    if (projectIdRef.current === project.id) return
    projectIdRef.current = project.id
    setDraft(project)
    setLayers([])
    setSelectedLayer(null)
    setHasUnsavedChanges(false)
    setPanel(null)
    setZoom(100)
    setActiveFilter('none')
    setFilterIntensity(100)
    setAdjustments(defaultCanvasAdjustments)
  }, [project])

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const updateSize = () => setViewportSize({ height: viewport.clientHeight, width: viewport.clientWidth })
    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [])

  function updateCanvas(content: Record<string, unknown>, background: string | undefined) {
    setDraft((current) => ({ ...current, background, content }))
    setHasUnsavedChanges(true)
  }

  function togglePanel(next: Panel) {
    setPanel((current) => current === next ? null : next)
  }

  function chooseTextPreset(preset: TextPreset) {
    try {
      if (selectedLayer?.kind === 'text') canvasRef.current?.applyTextPreset(preset)
      else canvasRef.current?.addText(preset)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible d’appliquer ce style.')
    }
    setPanel('text')
  }

  function selectLayer(selection: SelectedLayer | null) {
    setSelectedLayer(selection)
    if (selection?.kind === 'text') setPanel('text')
    if (selection?.kind === 'image') setPanel('image')
  }

  function applyGlobalFilter(filter: ImageFilter, intensity = filterIntensity) {
    setActiveFilter(filter)
    canvasRef.current?.setGlobalFilter(filter, intensity)
    setPanel('filter')
  }

  function changeFilterIntensity(intensity: number) {
    setFilterIntensity(intensity)
    if (activeFilter !== 'none') canvasRef.current?.setGlobalFilter(activeFilter, intensity)
    setPanel('filter')
  }

  function updateAdjustments(nextAdjustments: CanvasAdjustments) {
    setAdjustments(nextAdjustments)
    canvasRef.current?.setAdjustments(nextAdjustments)
    setPanel('settings')
  }

  async function addImage(file?: File) {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return toast.error('Choisissez une image JPEG, PNG ou WebP.')
    if (file.size > maximumImageSize) return toast.error('Pour un calque, choisissez une image de 2 Mo maximum.')
    try {
      await canvasRef.current?.addImage(file)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible d’ajouter cette image.')
    } finally {
      if (imageInputRef.current) imageInputRef.current.value = ''
    }
  }

  function updateTextStyle(style: Parameters<FabricCanvasHandle['setActiveTextStyle']>[0]) {
    try {
      canvasRef.current?.setActiveTextStyle(style)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Sélectionnez un texte.')
    }
  }

  function updateFill(color: string) {
    try {
      canvasRef.current?.setActiveFill(color)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Sélectionnez un élément coloré.')
    }
  }

  function updateObjectStyle(style: Parameters<FabricCanvasHandle['setActiveObjectStyle']>[0]) {
    try {
      canvasRef.current?.setActiveObjectStyle(style)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Sélectionnez un calque.')
    }
  }

  function setFormat(id: string) {
    const format = projectFormats.find((item) => item.id === id)
    if (!format) return
    canvasRef.current?.setFormat(format)
    setDraft((current) => ({ ...current, format }))
    setHasUnsavedChanges(true)
    setZoom(100)
  }

  async function saveProject() {
    try {
      const dataUrl = await canvasRef.current?.exportPng()
      const renderedImage = dataUrl ? await (await fetch(dataUrl)).blob() : undefined
      await onSave({ ...draft, renderedImage })
      setHasUnsavedChanges(false)
      toast.success('Projet et aperçu PNG enregistrés.')
      return true
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible d’enregistrer le projet.')
      return false
    }
  }

  async function exportImage() {
    const dataUrl = await canvasRef.current?.exportPng()
    if (!dataUrl) {
      toast.error('Impossible d’exporter cette image.')
      return
    }
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = `${draft.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'postframe'}.png`
    link.click()
    toast.success('Image exportée en PNG.')
  }

  function requestExit() {
    if (hasUnsavedChanges) setIsExitDialogOpen(true)
    else onBack()
  }

  function dropLayer(event: DragEvent<HTMLElement>, index: number) {
    event.preventDefault()
    if (draggedLayerId) canvasRef.current?.reorderLayer(draggedLayerId, index)
    setDraggedLayerId(null)
  }

  function startPan(event: PointerEvent<HTMLDivElement>) {
    if (!isPanMode && event.button !== 1) return
    const viewport = viewportRef.current
    if (!viewport) return
    event.preventDefault()
    viewport.setPointerCapture(event.pointerId)
    panStartRef.current = { left: viewport.scrollLeft, top: viewport.scrollTop, x: event.clientX, y: event.clientY }
    setIsPanning(true)
  }

  function movePan(event: PointerEvent<HTMLDivElement>) {
    const viewport = viewportRef.current
    const start = panStartRef.current
    if (!viewport || !start) return
    viewport.scrollLeft = start.left - (event.clientX - start.x)
    viewport.scrollTop = start.top - (event.clientY - start.y)
  }

  function stopPan() {
    panStartRef.current = null
    setIsPanning(false)
  }

  function changeZoom(requestedZoom: number, point?: { x: number; y: number }) {
    const viewport = viewportRef.current
    const canvas = canvasWrapRef.current
    const nextZoom = Math.max(25, Math.min(200, Math.round(requestedZoom / 5) * 5))
    if (!viewport || !canvas || nextZoom === zoom) {
      setZoom(nextZoom)
      return
    }

    const viewportRect = viewport.getBoundingClientRect()
    const before = canvas.getBoundingClientRect()
    const focusX = point?.x ?? viewportRect.left + viewportRect.width / 2
    const focusY = point?.y ?? viewportRect.top + viewportRect.height / 2
    const relativeX = Math.max(0, Math.min(1, (focusX - before.left) / before.width))
    const relativeY = Math.max(0, Math.min(1, (focusY - before.top) / before.height))

    setZoom(nextZoom)
    requestAnimationFrame(() => {
      const after = canvas.getBoundingClientRect()
      const shiftedX = after.left + after.width * relativeX
      const shiftedY = after.top + after.height * relativeY
      viewport.scrollLeft += shiftedX - focusX
      viewport.scrollTop += shiftedY - focusY
    })
  }

  function zoomWithWheel(event: WheelEvent<HTMLDivElement>) {
    if (!event.ctrlKey && !event.metaKey) return
    event.preventDefault()
    changeZoom(zoom + (event.deltaY < 0 ? 10 : -10), { x: event.clientX, y: event.clientY })
  }

  const selectedKind = selectedLayer?.kind
  const canvasRatio = draft.format.width / draft.format.height
  const fitWidth = Math.max(180, Math.min(viewportSize.width - 64, (viewportSize.height - 64) * canvasRatio))
  const canvasDisplayWidth = fitWidth * (zoom / 100)

  return (
    <div className="editor-shell">
      <header className="editor-topbar">
        <button type="button" className="editor-back" onClick={requestExit}>← Galerie</button>
        <div className="editor-project-name"><span>Projet</span><strong>{draft.name}</strong></div>
        <EditorActionMenu onSave={async () => { await saveProject() }} onExport={exportImage} onQuit={requestExit} />
      </header>

      <main className={`editor-layout ${panel ? 'has-panel' : ''}`}>
        <aside className="editor-tools" aria-label="Outils de création">
          <button type="button" onClick={() => imageInputRef.current?.click()}><ImageSquare size={21} /><span>Image</span></button>
          <button type="button" onClick={() => togglePanel('text')} className={panel === 'text' ? 'is-active' : ''}><TextT size={21} /><span>Texte</span></button>
          <button type="button" onClick={() => togglePanel('settings')} className={panel === 'settings' ? 'is-active' : ''}><Faders size={21} /><span>Réglages</span></button>
          <button type="button" onClick={() => togglePanel('layers')} className={panel === 'layers' ? 'is-active' : ''}><StackSimple size={21} /><span>Calques</span></button>
          <button type="button" onClick={() => togglePanel('format')} className={panel === 'format' ? 'is-active' : ''}><Crop size={21} /><span>Format</span></button>
          <button type="button" onClick={() => togglePanel('filter')} className={panel === 'filter' ? 'is-active' : ''}><SlidersHorizontal size={21} /><span>Filtre</span></button>
          <label className="editor-color-tool"><Palette size={21} /><span>Fond</span><input type="color" aria-label="Couleur de fond" value={draft.background ?? '#ffffff'} onChange={(event) => canvasRef.current?.setBackground(event.target.value)} /></label>
          <input ref={imageInputRef} className="editor-file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void addImage(event.target.files?.[0])} />
        </aside>

        {panel && (
          <aside className={`editor-inspector ${panel === 'layers' ? 'is-layers' : ''}`} aria-label="Réglages de l’éditeur">
            <div className="inspector-heading">
              {panel === 'layers' ? <StackSimple size={20} /> : panel === 'image' ? <ImageSquare size={20} /> : panel === 'text' ? <TextT size={20} /> : panel === 'settings' ? <Faders size={20} /> : panel === 'shapes' ? <Shapes size={20} /> : panel === 'format' ? <Crop size={20} /> : <SlidersHorizontal size={20} />}
              <h2>{panel === 'layers' ? 'Calques' : panel === 'image' ? 'Image' : panel === 'text' ? 'Texte' : panel === 'settings' ? 'Réglages' : panel === 'shapes' ? 'Formes' : panel === 'format' ? 'Format' : 'Filtre global'}</h2>
              <button className="icon-button" onClick={() => setPanel(null)} aria-label="Fermer le panneau"><X size={16} /></button>
            </div>

            {panel === 'layers' && (
              <>
                <div className="layer-list" aria-label="Liste des calques">
                  {layers.length ? layers.map((layer, index) => (
                    <div
                      key={layer.id}
                      draggable={layer.kind !== 'filter'}
                      className={`layer-row ${selectedLayer?.id === layer.id ? 'is-selected' : ''}`}
                      onDragStart={() => setDraggedLayerId(layer.id)}
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => dropLayer(event, index)}
                    >
                      {layer.kind !== 'filter' && (
                        <button type="button" className="layer-delete" onClick={() => canvasRef.current?.removeLayer(layer.id)} aria-label={`Supprimer ${layer.name}`}><Trash size={14} /></button>
                      )}
                      <button className="layer-select" type="button" onClick={() => canvasRef.current?.selectLayer(layer.id)}>
                        {layer.kind === 'text' ? <TextT size={16} /> : layer.kind === 'image' ? <ImageSquare size={16} /> : layer.kind === 'filter' ? <SlidersHorizontal size={16} /> : <Shapes size={16} />}
                        <span><strong>{layer.name}</strong><small>{layer.kind === 'filter' ? 'Effet global' : 'Glissez pour réordonner'}</small></span>
                      </button>
                      {layer.kind !== 'filter' && (
                        <span className="layer-row-actions">
                          <button type="button" disabled={index === 0} onClick={() => canvasRef.current?.reorderLayer(layer.id, index - 1)} aria-label={`Monter ${layer.name}`}><CaretUp size={14} /></button>
                          <button type="button" disabled={index === layers.length - 1} onClick={() => canvasRef.current?.reorderLayer(layer.id, index + 1)} aria-label={`Descendre ${layer.name}`}><CaretDown size={14} /></button>
                        </span>
                      )}
                    </div>
                  )) : <p className="inspector-hint">Ajoutez une image, un texte ou une forme.</p>}
                </div>

                {selectedLayer && panelAllowsInlineLayerDetails(panel) && (
                  <section className="inspector-section">
                    <div className="layers-heading">
                      <button type="button" className="inspector-delete" onClick={() => canvasRef.current?.removeActiveLayer()} aria-label="Supprimer le calque"><Trash size={16} /></button>
                      <h3>{selectedLayer.name}</h3>
                    </div>

                    {selectedLayer.kind === 'text' && (
                      <div className="inspector-fields">
                        <label><span>Police</span><select value={selectedLayer.fontFamily ?? 'Arial'} onChange={(event) => updateTextStyle({ fontFamily: event.target.value })}>{fonts.map((font) => <option key={font}>{font}</option>)}</select></label>
                        <div className="field-pair">
                          <label><span>Taille</span><input type="number" min="8" max="500" value={Math.round(selectedLayer.fontSize ?? 32)} onChange={(event) => updateTextStyle({ fontSize: Number(event.target.value) || 32 })} /></label>
                          <label className="color-field"><span>Couleur</span><input type="color" value={selectedLayer.fill ?? '#1f1d1b'} onChange={(event) => updateTextStyle({ fill: event.target.value })} /></label>
                        </div>
                        <div className="style-actions" aria-label="Style du texte">
                          <button className={selectedLayer.fontWeight === 'bold' ? 'is-active' : ''} onClick={() => updateTextStyle({ fontWeight: selectedLayer.fontWeight === 'bold' ? 'normal' : 'bold' })}>G</button>
                          <button className={selectedLayer.fontStyle === 'italic' ? 'is-active' : ''} onClick={() => updateTextStyle({ fontStyle: selectedLayer.fontStyle === 'italic' ? 'normal' : 'italic' })}>I</button>
                          <button className={selectedLayer.underline ? 'is-active' : ''} onClick={() => updateTextStyle({ underline: !selectedLayer.underline })}>S</button>
                        </div>
                        <label><span>Alignement</span><select value={selectedLayer.textAlign ?? 'left'} onChange={(event) => updateTextStyle({ textAlign: event.target.value })}><option value="left">Gauche</option><option value="center">Centré</option><option value="right">Droite</option><option value="justify">Justifié</option></select></label>
                        <div className="field-pair">
                          <label><span>Interligne</span><input type="number" min="0.5" max="3" step="0.05" value={Number((selectedLayer.lineHeight ?? 1.16).toFixed(2))} onChange={(event) => updateTextStyle({ lineHeight: Number(event.target.value) || 1.16 })} /></label>
                          <label><span>Espacement</span><input type="number" min="-200" max="1000" step="10" value={Math.round(selectedLayer.charSpacing ?? 0)} onChange={(event) => updateTextStyle({ charSpacing: Number(event.target.value) || 0 })} /></label>
                        </div>
                        <div className="field-pair">
                          <label><span>Contour</span><input type="number" min="0" max="40" value={Math.round(selectedLayer.strokeWidth ?? 0)} onChange={(event) => updateTextStyle({ stroke: event.target.value === '0' ? undefined : '#000000', strokeWidth: Number(event.target.value) || 0 })} /></label>
                          <label><span>Opacité %</span><input type="number" min="0" max="100" value={Math.round((selectedLayer.opacity ?? 1) * 100)} onChange={(event) => updateTextStyle({ opacity: Math.max(0, Math.min(1, Number(event.target.value) / 100)) })} /></label>
                        </div>
                      </div>
                    )}

                    {selectedLayer.kind === 'shape' && (
                      <div className="inspector-fields">
                        <label className="color-field"><span>Couleur</span><input type="color" value={selectedLayer.fill ?? '#e76b4d'} onChange={(event) => updateFill(event.target.value)} /></label>
                        <div className="field-pair">
                          <label><span>Rotation</span><input type="number" min="-360" max="360" value={Math.round(selectedLayer.angle ?? 0)} onChange={(event) => updateObjectStyle({ angle: Number(event.target.value) || 0 })} /></label>
                          <label><span>Opacité %</span><input type="number" min="0" max="100" value={Math.round((selectedLayer.opacity ?? 1) * 100)} onChange={(event) => updateObjectStyle({ opacity: Math.max(0, Math.min(1, Number(event.target.value) / 100)) })} /></label>
                        </div>
                      </div>
                    )}

                    {selectedKind === 'image' && (
                      <div className="image-crop-actions">
                        <p className="inspector-hint">Remplissez ou ajustez l’image, puis déplacez-la directement sur le canevas pour choisir le cadrage.</p>
                        <div>
                          <button onClick={() => canvasRef.current?.cropActiveImage()}><Crop size={15} /> Remplir</button>
                          <button onClick={() => canvasRef.current?.containActiveImage()}><ArrowsIn size={15} /> Ajuster</button>
                          <button onClick={() => canvasRef.current?.centerActiveImage()}>Centrer</button>
                        </div>
                        <div>
                          <button onClick={() => canvasRef.current?.scaleActiveImage(0.9)}><Minus size={15} /> Image</button>
                          <button onClick={() => canvasRef.current?.scaleActiveImage(1.1)}><Plus size={15} /> Image</button>
                        </div>
                      </div>
                    )}
                  </section>
                )}
              </>
            )}

            {panel === 'image' && selectedLayer?.kind === 'image' && (
              <div className="image-crop-actions">
                <p className="inspector-hint">Remplissez ou ajustez l’image, puis déplacez-la directement sur le canvas pour choisir le cadrage.</p>
                <div>
                  <button onClick={() => canvasRef.current?.cropActiveImage()}><Crop size={15} /> Remplir</button>
                  <button onClick={() => canvasRef.current?.containActiveImage()}><ArrowsIn size={15} /> Ajuster</button>
                  <button onClick={() => canvasRef.current?.centerActiveImage()}>Centrer</button>
                </div>
                <div>
                  <button onClick={() => canvasRef.current?.scaleActiveImage(0.9)}><Minus size={15} /> Image</button>
                  <button onClick={() => canvasRef.current?.scaleActiveImage(1.1)}><Plus size={15} /> Image</button>
                </div>
              </div>
            )}

            {panel === 'text' && (
              <>
                <div className="text-preset-grid">
                  {textPresets.map((preset) => (
                    <button key={preset.id} type="button" onClick={() => chooseTextPreset(preset.id)}>
                      <span className={`text-preset-sample is-${preset.id}`}>{preset.sample}</span>
                      <strong>{preset.label}</strong>
                    </button>
                  ))}
                </div>
                {selectedLayer?.kind === 'text' ? (
                  <div className="inspector-fields text-properties">
                    <label><span>Police</span><select value={selectedLayer.fontFamily ?? 'Arial'} onChange={(event) => updateTextStyle({ fontFamily: event.target.value })}>{fonts.map((font) => <option key={font}>{font}</option>)}</select></label>
                    <div className="field-pair">
                      <label><span>Taille</span><input type="number" min="8" max="500" value={Math.round(selectedLayer.fontSize ?? 32)} onChange={(event) => updateTextStyle({ fontSize: Number(event.target.value) || 32 })} /></label>
                      <label className="color-field"><span>Couleur</span><input type="color" value={selectedLayer.fill ?? '#1f1d1b'} onChange={(event) => updateTextStyle({ fill: event.target.value })} /></label>
                    </div>
                    <div className="style-actions" aria-label="Style du texte">
                      <button className={selectedLayer.fontWeight === 'bold' ? 'is-active' : ''} onClick={() => updateTextStyle({ fontWeight: selectedLayer.fontWeight === 'bold' ? 'normal' : 'bold' })}>G</button>
                      <button className={selectedLayer.fontStyle === 'italic' ? 'is-active' : ''} onClick={() => updateTextStyle({ fontStyle: selectedLayer.fontStyle === 'italic' ? 'normal' : 'italic' })}>I</button>
                      <button className={selectedLayer.underline ? 'is-active' : ''} onClick={() => updateTextStyle({ underline: !selectedLayer.underline })}>S</button>
                    </div>
                    <label><span>Alignement</span><select value={selectedLayer.textAlign ?? 'center'} onChange={(event) => updateTextStyle({ textAlign: event.target.value })}><option value="left">Gauche</option><option value="center">Centré</option><option value="right">Droite</option><option value="justify">Justifié</option></select></label>
                    <div className="field-pair">
                      <label><span>Interligne</span><input type="number" min="0.5" max="3" step="0.05" value={Number((selectedLayer.lineHeight ?? 1.16).toFixed(2))} onChange={(event) => updateTextStyle({ lineHeight: Number(event.target.value) || 1.16 })} /></label>
                      <label><span>Espacement</span><input type="number" min="-200" max="1000" step="10" value={Math.round(selectedLayer.charSpacing ?? 0)} onChange={(event) => updateTextStyle({ charSpacing: Number(event.target.value) || 0 })} /></label>
                    </div>
                    <div className="field-pair">
                      <label><span>Contour</span><input type="number" min="0" max="40" value={Math.round(selectedLayer.strokeWidth ?? 0)} onChange={(event) => updateTextStyle({ stroke: selectedLayer.stroke ?? '#000000', strokeWidth: Number(event.target.value) || 0 })} /></label>
                      <label className="color-field"><span>Couleur contour</span><input type="color" value={selectedLayer.stroke ?? '#000000'} onChange={(event) => updateTextStyle({ stroke: event.target.value })} /></label>
                    </div>
                    <label><span>Opacité</span><input type="range" min="0" max="100" value={Math.round((selectedLayer.opacity ?? 1) * 100)} onChange={(event) => updateTextStyle({ opacity: Number(event.target.value) / 100 })} /></label>
                  </div>
                ) : <p className="inspector-hint">Choisissez un style pour ajouter un texte centré, ou sélectionnez un texte existant.</p>}
              </>
            )}

            {panel === 'shapes' && (
              <>
                <div className="shape-actions">
                  <span>Ajouter une forme</span>
                  <div>{shapes.map((shape) => <button key={shape.kind} onClick={() => canvasRef.current?.addShape(shape.kind)}>{shape.label}</button>)}</div>
                </div>
                {selectedLayer?.kind === 'shape' && (
                  <div className="inspector-fields">
                    <label className="color-field"><span>Couleur</span><input type="color" value={selectedLayer.fill ?? '#e76b4d'} onChange={(event) => updateFill(event.target.value)} /></label>
                    <div className="field-pair">
                      <label><span>Rotation</span><input type="number" min="-360" max="360" value={Math.round(selectedLayer.angle ?? 0)} onChange={(event) => updateObjectStyle({ angle: Number(event.target.value) || 0 })} /></label>
                      <label><span>Opacité %</span><input type="number" min="0" max="100" value={Math.round((selectedLayer.opacity ?? 1) * 100)} onChange={(event) => updateObjectStyle({ opacity: Math.max(0, Math.min(1, Number(event.target.value) / 100)) })} /></label>
                    </div>
                  </div>
                )}
              </>
            )}

            {panel === 'settings' && (
              <div className="adjustment-panel">
                <p className="inspector-hint">Ces réglages s’appliquent à toute la composition et sont conservés dans le projet.</p>
                {adjustmentControls.map((control) => (
                  <label key={control.key} className="adjustment-control">
                    <span><strong>{control.label}</strong><output>{adjustments[control.key]}{control.unit}</output></span>
                    <input
                      type="range"
                      min={control.min}
                      max={control.max}
                      step="1"
                      value={adjustments[control.key]}
                      onChange={(event) => updateAdjustments({ ...adjustments, [control.key]: Number(event.target.value) })}
                    />
                  </label>
                ))}
                <button type="button" className="reset-adjustments" onClick={() => updateAdjustments(defaultCanvasAdjustments)}>Réinitialiser les réglages</button>
              </div>
            )}

            {panel === 'format' && (
              <div className="format-list">
                <p className="inspector-hint">Le format change le cadre du projet sans étirer les calques.</p>
                {projectFormats.map((format) => (
                  <button className={draft.format.id === format.id ? 'is-active' : ''} key={format.id} onClick={() => setFormat(format.id)}>
                    <span className={`format-shape ${format.id}`} />
                    <span><strong>{format.label}</strong><small>{format.width} × {format.height} px</small></span>
                  </button>
                ))}
              </div>
            )}

            {panel === 'filter' && (
              <div className="filter-panel">
                <p className="inspector-hint">Le filtre couvre toujours toute la composition et reste enregistré comme calque global.</p>
                <div className="filter-card-grid">
                  {filterOptions.map((filter) => (
                    <button key={filter.id} type="button" className={activeFilter === filter.id ? 'is-active' : ''} onClick={() => applyGlobalFilter(filter.id)}>
                      <span className="filter-preview">
                        {(draft.renderedImageUrl ?? draft.image?.url)
                          ? <img src={draft.renderedImageUrl ?? draft.image?.url} alt="" style={{ filter: filterPreviewCss(filter.id) }} />
                          : <span className="filter-preview-placeholder" style={{ filter: filterPreviewCss(filter.id) }} />}
                      </span>
                      <strong>{filter.label}</strong>
                    </button>
                  ))}
                </div>
                <label className="filter-intensity">
                  <span><strong>Intensité</strong><output>{filterIntensity}%</output></span>
                  <input type="range" min="0" max="100" step="1" value={filterIntensity} disabled={activeFilter === 'none'} onChange={(event) => changeFilterIntensity(Number(event.target.value))} />
                </label>
              </div>
            )}
          </aside>
        )}

        <section className="editor-stage" aria-label="Zone de composition">
          <div
            ref={viewportRef}
            className={`canvas-viewport ${isPanMode ? 'is-pan-mode' : ''} ${isPanning ? 'is-panning' : ''}`}
            onPointerDown={startPan}
            onPointerMove={movePan}
            onPointerUp={stopPan}
            onPointerCancel={stopPan}
            onWheel={zoomWithWheel}
          >
            <div className="canvas-space">
              <div ref={canvasWrapRef} className="canvas-wrap" style={{ aspectRatio: `${draft.format.width} / ${draft.format.height}`, width: `${canvasDisplayWidth}px` }}>
                <FabricCanvas
                  ref={canvasRef}
                  project={project}
                  onAdjustmentsChange={setAdjustments}
                  onChange={updateCanvas}
                  onGlobalFilterChange={(filter, intensity) => { setActiveFilter(filter); setFilterIntensity(intensity) }}
                  onLayersChange={setLayers}
                  onSelectionChange={selectLayer}
                />
              </div>
            </div>
          </div>
          <div className="zoom-control" aria-label="Zoom et déplacement du canevas">
            <button type="button" onClick={() => changeZoom(zoom - 10)} aria-label="Dézoomer"><Minus size={15} /></button>
            <label title="Ctrl ou Cmd + molette pour zoomer sous le curseur"><span>{zoom}%</span><input type="range" min="25" max="200" step="5" value={zoom} onChange={(event) => changeZoom(Number(event.target.value))} aria-label="Niveau de zoom" /></label>
            <button type="button" onClick={() => changeZoom(zoom + 10)} aria-label="Zoomer"><Plus size={15} /></button>
            <button type="button" onClick={() => changeZoom(100)} aria-label="Ajuster à l’écran" title="Ajuster à l’écran"><ArrowsIn size={15} /></button>
            <button type="button" className={isPanMode ? 'is-active' : ''} onClick={() => setIsPanMode((value) => !value)} aria-label="Déplacer la zone de travail" title="Déplacer la zone de travail"><Hand size={15} /></button>
          </div>
        </section>
      </main>

      {isExitDialogOpen && (
        <UnsavedChangesDialog
          projectName={draft.name}
          onClose={() => setIsExitDialogOpen(false)}
          onLeaveWithoutSaving={() => { setIsExitDialogOpen(false); onBack() }}
          onSaveAndLeave={async () => { if (await saveProject()) { setIsExitDialogOpen(false); onBack() } }}
        />
      )}
    </div>
  )
}

function filterPreviewCss(filter: ImageFilter) {
  if (filter === 'grayscale') return 'grayscale(1)'
  if (filter === 'sepia') return 'sepia(0.82)'
  if (filter === 'brightness') return 'brightness(1.32)'
  if (filter === 'contrast') return 'contrast(1.4)'
  return 'none'
}

function panelAllowsInlineLayerDetails(panel: Panel) {
  return panel !== 'layers'
}
