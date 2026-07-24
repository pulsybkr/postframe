import { useEffect, useRef, useState, type DragEvent } from 'react'
import { toast } from 'react-hot-toast'
import { EditorActionMenu } from '../components/EditorActionMenu'
import { EditorInspector } from '../components/editor/EditorInspector'
import { EditorStage } from '../components/editor/EditorStage'
import { EditorToolbar } from '../components/editor/EditorToolbar'
import { maximumImageSize, type EditorPanel } from '../components/editor/config'
import { useCanvasViewport } from '../components/editor/useCanvasViewport'
import {
  type CanvasAdjustments,
  type CanvasLayer,
  type FabricCanvasHandle,
  type ImageFilter,
  type SelectedLayer,
  type TextPreset,
} from '../components/FabricCanvas'
import { UnsavedChangesDialog } from '../components/UnsavedChangesDialog'
import { projectFormats, type ProjectDraft } from '../lib/projects'

const defaultAdjustments: CanvasAdjustments = { brightness: 0, contrast: 0, hue: 0, saturation: 0, threshold: 0 }

type Props = {
  project: ProjectDraft
  onBack: () => void
  onSave: (project: ProjectDraft) => Promise<void>
}

export function EditorWorkspace({ project, onBack, onSave }: Props) {
  const canvasRef = useRef<FabricCanvasHandle>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const projectIdRef = useRef(project.id)
  const [draft, setDraft] = useState(project)
  const [layers, setLayers] = useState<CanvasLayer[]>([])
  const [selectedLayer, setSelectedLayer] = useState<SelectedLayer | null>(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [isExitDialogOpen, setIsExitDialogOpen] = useState(false)
  const [panel, setPanel] = useState<EditorPanel>(null)
  const [draggedLayerId, setDraggedLayerId] = useState<string | null>(null)
  const [activeFilter, setActiveFilter] = useState<ImageFilter>('none')
  const [filterIntensity, setFilterIntensity] = useState(100)
  const [adjustments, setAdjustments] = useState<CanvasAdjustments>(defaultAdjustments)
  const viewport = useCanvasViewport()
  const { resetViewport } = viewport

  useEffect(() => {
    if (projectIdRef.current === project.id) return
    projectIdRef.current = project.id
    setDraft(project)
    setLayers([])
    setSelectedLayer(null)
    setHasUnsavedChanges(false)
    setPanel(null)
    setActiveFilter('none')
    setFilterIntensity(100)
    setAdjustments(defaultAdjustments)
    resetViewport()
  }, [project, resetViewport]) // The project id is the intentional reset boundary.

  function updateCanvas(content: Record<string, unknown>, background: string | undefined) {
    setDraft((current) => ({ ...current, background, content }))
    setHasUnsavedChanges(true)
  }

  function togglePanel(next: EditorPanel) {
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
  }

  function updateAdjustments(next: CanvasAdjustments) {
    setAdjustments(next)
    canvasRef.current?.setAdjustments(next)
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

  function safelyUpdate(action: () => void, fallback: string) {
    try {
      action()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : fallback)
    }
  }

  function setFormat(id: string) {
    const format = projectFormats.find((item) => item.id === id)
    if (!format) return
    canvasRef.current?.setFormat(format)
    setDraft((current) => ({ ...current, format }))
    setHasUnsavedChanges(true)
    viewport.changeZoom(100)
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

  const canvasRatio = draft.format.width / draft.format.height
  const fitWidth = Math.max(180, Math.min(viewport.viewportSize.width - 64, (viewport.viewportSize.height - 64) * canvasRatio))
  const canvasDisplayWidth = fitWidth * (viewport.zoom / 100)

  return (
    <div className="editor-shell">
      <header className="editor-topbar">
        <button type="button" className="editor-back" onClick={requestExit}>← Galerie</button>
        <div className="editor-project-name"><span>Projet</span><strong>{draft.name}</strong></div>
        <EditorActionMenu onSave={async () => { await saveProject() }} onExport={exportImage} onQuit={requestExit} />
      </header>

      <main className={`editor-layout ${panel ? 'has-panel' : ''}`}>
        <EditorToolbar
          background={draft.background ?? '#ffffff'}
          imageInputRef={imageInputRef}
          onBackgroundChange={(color) => canvasRef.current?.setBackground(color)}
          onImageChange={(file) => void addImage(file)}
          onTogglePanel={togglePanel}
          panel={panel}
        />
        {panel && (
          <EditorInspector
            activeFilter={activeFilter}
            adjustments={adjustments}
            canvas={canvasRef.current}
            draft={draft}
            draggedLayerId={draggedLayerId}
            filterIntensity={filterIntensity}
            layers={layers}
            onAdjustmentsChange={updateAdjustments}
            onClose={() => setPanel(null)}
            onDragStart={setDraggedLayerId}
            onDropLayer={dropLayer}
            onFilterChange={applyGlobalFilter}
            onFilterIntensityChange={changeFilterIntensity}
            onFillChange={(color) => safelyUpdate(() => canvasRef.current?.setActiveFill(color), 'Sélectionnez un élément coloré.')}
            onFormatChange={setFormat}
            onObjectStyleChange={(style) => safelyUpdate(() => canvasRef.current?.setActiveObjectStyle(style), 'Sélectionnez un calque.')}
            onTextPreset={chooseTextPreset}
            onTextStyleChange={(style) => safelyUpdate(() => canvasRef.current?.setActiveTextStyle(style), 'Sélectionnez un texte.')}
            panel={panel}
            selectedLayer={selectedLayer}
          />
        )}
        <EditorStage
          canvasDisplayWidth={canvasDisplayWidth}
          canvasRef={canvasRef}
          canvasWrapRef={viewport.canvasWrapRef}
          draft={draft}
          isPanMode={viewport.isPanMode}
          isPanning={viewport.isPanning}
          onAdjustmentsChange={setAdjustments}
          onCanvasChange={updateCanvas}
          onGlobalFilterChange={(filter, intensity) => { setActiveFilter(filter); setFilterIntensity(intensity) }}
          onLayersChange={setLayers}
          onPanModeChange={viewport.setIsPanMode}
          onPointerDown={viewport.startPan}
          onPointerMove={viewport.movePan}
          onPointerStop={viewport.stopPan}
          onSelectionChange={selectLayer}
          onWheel={viewport.zoomWithWheel}
          onZoomChange={viewport.changeZoom}
          project={project}
          viewportRef={viewport.viewportRef}
          zoom={viewport.zoom}
        />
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
