import { ArrowDown, ArrowLeft, ArrowUp, ImageSquare, Palette, Shapes, StackSimple, TextT, Trash, UploadSimple } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-hot-toast'
import { EditorActionMenu } from '../components/EditorActionMenu'
import { FabricCanvas, type CanvasLayer, type FabricCanvasHandle, type ImageFilter, type SelectedLayer } from '../components/FabricCanvas'
import { UnsavedChangesDialog } from '../components/UnsavedChangesDialog'
import type { ProjectDraft } from '../lib/projects'

const maximumImageSize = 2 * 1024 * 1024
const fonts = ['Arial', 'Georgia', 'Helvetica', 'Impact', 'Trebuchet MS']

export function EditorWorkspace({ project, onBack, onSave }: { project: ProjectDraft; onBack: () => void; onSave: (project: ProjectDraft) => Promise<void> }) {
  const canvasRef = useRef<FabricCanvasHandle>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const projectIdRef = useRef(project.id)
  const [draft, setDraft] = useState(project)
  const [layers, setLayers] = useState<CanvasLayer[]>([])
  const [selectedLayer, setSelectedLayer] = useState<SelectedLayer | null>(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [isExitDialogOpen, setIsExitDialogOpen] = useState(false)

  useEffect(() => {
    if (projectIdRef.current === project.id) return
    projectIdRef.current = project.id
    setDraft(project)
    setLayers([])
    setSelectedLayer(null)
    setHasUnsavedChanges(false)
  }, [project])

  function updateCanvas(content: Record<string, unknown>, background: string | undefined) {
    setDraft((currentDraft) => ({ ...currentDraft, background, content }))
    setHasUnsavedChanges(true)
  }

  function addText() {
    canvasRef.current?.addText()
  }

  function addShape() {
    canvasRef.current?.addShape()
  }

  function chooseImage() {
    imageInputRef.current?.click()
  }

  async function addImage(file?: File) {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Choisissez une image JPEG, PNG ou WebP.')
      return
    }
    if (file.size > maximumImageSize) {
      toast.error('Pour un calque, choisissez une image de 2 Mo maximum.')
      return
    }

    try {
      await canvasRef.current?.addImage(file)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible d’ajouter cette image.')
    } finally {
      if (imageInputRef.current) imageInputRef.current.value = ''
    }
  }

  function setBackground(color: string) {
    canvasRef.current?.setBackground(color)
  }

  function setFilter(filter: ImageFilter) {
    try {
      canvasRef.current?.setFilter(filter)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible d’appliquer ce filtre.')
    }
  }

  function updateTextStyle(style: { fontFamily?: string; fontSize?: number; fill?: string }) {
    try {
      canvasRef.current?.setActiveTextStyle(style)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible de modifier ce texte.')
    }
  }

  function updateFill(color: string) {
    try {
      canvasRef.current?.setActiveFill(color)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible de modifier cette couleur.')
    }
  }

  function moveLayer(direction: 'forward' | 'backward') {
    try {
      canvasRef.current?.moveActiveLayer(direction)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible de déplacer ce calque.')
    }
  }

  function removeLayer() {
    try {
      canvasRef.current?.removeActiveLayer()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible de supprimer ce calque.')
    }
  }

  async function saveProject() {
    try {
      await onSave(draft)
      setHasUnsavedChanges(false)
      toast.success('Projet enregistré.')
      return true
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible d’enregistrer le projet.')
      return false
    }
  }

  function requestExit() {
    if (hasUnsavedChanges) {
      setIsExitDialogOpen(true)
      return
    }
    onBack()
  }

  function leaveWithoutSaving() {
    setIsExitDialogOpen(false)
    onBack()
  }

  async function saveAndLeave() {
    if (!await saveProject()) return
    setIsExitDialogOpen(false)
    onBack()
  }

  async function exportImage() {
    try {
      const dataUrl = canvasRef.current?.exportPng()
      if (!dataUrl) throw new Error('canvas-unavailable')
      const link = document.createElement('a')
      link.href = dataUrl
      link.download = `${draft.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'postframe'}.png`
      link.click()
      toast.success('Image exportée en PNG.')
    } catch {
      toast.error('Impossible d’exporter cette image pour le moment.')
    }
  }

  const selectedKind = selectedLayer?.kind

  return (
    <div className="editor-shell">
      <header className="editor-topbar">
        <button type="button" className="editor-back" onClick={requestExit}><ArrowLeft size={18} /> Bibliothèque</button>
        <div className="editor-project-name"><span>Projet</span><strong>{draft.name}</strong></div>
        <EditorActionMenu onSave={async () => { await saveProject() }} onExport={exportImage} onQuit={requestExit} />
      </header>
      <main className="editor-layout">
        <aside className="editor-tools" aria-label="Outils de création">
          <button type="button" onClick={chooseImage}><ImageSquare size={21} /><span>Image</span></button>
          <button type="button" onClick={addText}><TextT size={21} /><span>Texte</span></button>
          <button type="button" onClick={addShape}><Shapes size={21} /><span>Éléments</span></button>
          <label className="editor-color-tool"><Palette size={21} /><span>Fond</span><input type="color" aria-label="Couleur de fond" value={draft.background ?? '#ffffff'} onChange={(event) => setBackground(event.target.value)} /></label>
          <button type="button" onClick={chooseImage}><UploadSimple size={21} /><span>Import</span></button>
          <input ref={imageInputRef} className="editor-file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void addImage(event.target.files?.[0])} />
        </aside>
        <aside className="editor-inspector" aria-label="Calques et réglages">
          <div className="inspector-heading"><StackSimple size={20} /><h2>Calques</h2><span>{layers.length}</span></div>
          <div className="layer-list" aria-label="Liste des calques">
            {layers.length ? layers.map((layer) => (
              <button type="button" key={layer.id} className={`layer-row ${selectedLayer?.id === layer.id ? 'is-selected' : ''}`} onClick={() => canvasRef.current?.selectLayer(layer.id)}>
                {layer.kind === 'text' ? <TextT size={16} /> : layer.kind === 'image' ? <ImageSquare size={16} /> : <Shapes size={16} />}
                <span><strong>{layer.name}</strong><small>{layer.kind === 'text' ? 'Texte' : layer.kind === 'image' ? 'Image' : 'Forme'}</small></span>
              </button>
            )) : <p className="inspector-hint">Ajoutez une image, un texte ou une forme. Ils apparaîtront ici.</p>}
          </div>

          {selectedLayer ? (
            <section className="inspector-section" aria-labelledby="selection-settings-title">
              <div className="layers-heading"><h3 id="selection-settings-title">{selectedLayer.name}</h3><button type="button" className="inspector-delete" onClick={removeLayer} aria-label="Supprimer le calque"><Trash size={16} /></button></div>
              <div className="layer-order-actions">
                <button type="button" onClick={() => moveLayer('forward')}><ArrowUp size={15} /> Avancer</button>
                <button type="button" onClick={() => moveLayer('backward')}><ArrowDown size={15} /> Reculer</button>
              </div>
              {selectedKind === 'text' && (
                <div className="inspector-fields">
                  <label><span>Police</span><select value={selectedLayer.fontFamily ?? 'Arial'} onChange={(event) => updateTextStyle({ fontFamily: event.target.value })}>{fonts.map((font) => <option key={font} value={font}>{font}</option>)}</select></label>
                  <label><span>Taille</span><input type="number" min="12" max="360" value={Math.round(selectedLayer.fontSize ?? 32)} onChange={(event) => updateTextStyle({ fontSize: Number(event.target.value) || 32 })} /></label>
                  <label className="color-field"><span>Couleur</span><input type="color" value={selectedLayer.fill ?? '#1f1d1b'} onChange={(event) => updateTextStyle({ fill: event.target.value })} /></label>
                </div>
              )}
              {selectedKind === 'shape' && <label className="color-field inspector-field"><span>Couleur</span><input type="color" value={selectedLayer.fill ?? '#e76b4d'} onChange={(event) => updateFill(event.target.value)} /></label>}
              {selectedKind === 'image' && (
                <>
                  <p className="inspector-hint">Utilisez les poignées sur le canevas pour redimensionner ou pivoter l’image.</p>
                  <div className="filter-actions" aria-label="Filtres d’image">
                    <button type="button" onClick={() => setFilter('none')}>Original</button>
                    <button type="button" onClick={() => setFilter('grayscale')}>Niveaux de gris</button>
                    <button type="button" onClick={() => setFilter('sepia')}>Sépia</button>
                    <button type="button" onClick={() => setFilter('brightness')}>Lumière</button>
                  </div>
                </>
              )}
            </section>
          ) : (
            <section className="inspector-section">
              <div className="layers-heading"><h3>Document</h3></div>
              <dl className="document-details">
                <div><dt>Format</dt><dd>{draft.format.label}</dd></div>
                <div><dt>Dimensions</dt><dd>{draft.format.width} × {draft.format.height} px</dd></div>
                <div><dt>Fond</dt><dd><span className="background-swatch" style={{ background: draft.background ?? '#ffffff' }} aria-hidden="true" /> {draft.background ?? '#ffffff'}</dd></div>
              </dl>
            </section>
          )}
        </aside>
        <section className="editor-stage" aria-label="Zone de composition">
          <div className="canvas-wrap" style={{ aspectRatio: `${draft.format.width} / ${draft.format.height}` }}>
            <FabricCanvas ref={canvasRef} project={project} onChange={updateCanvas} onLayersChange={setLayers} onSelectionChange={setSelectedLayer} />
          </div>
        </section>
      </main>
      {isExitDialogOpen && <UnsavedChangesDialog projectName={draft.name} onClose={() => setIsExitDialogOpen(false)} onLeaveWithoutSaving={leaveWithoutSaving} onSaveAndLeave={saveAndLeave} />}
    </div>
  )
}
