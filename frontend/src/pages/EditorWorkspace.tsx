import { Crop, ImageSquare, Palette, Shapes, SlidersHorizontal, StackSimple, TextT, Trash, X } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { toast } from 'react-hot-toast'
import { EditorActionMenu } from '../components/EditorActionMenu'
import { FabricCanvas, type CanvasLayer, type FabricCanvasHandle, type ImageFilter, type SelectedLayer, type ShapeKind } from '../components/FabricCanvas'
import { UnsavedChangesDialog } from '../components/UnsavedChangesDialog'
import { projectFormats, type ProjectDraft } from '../lib/projects'

const maximumImageSize = 2 * 1024 * 1024
const fonts = ['Arial', 'Georgia', 'Helvetica', 'Impact', 'Trebuchet MS']
type Panel = 'layers' | 'format' | 'filter' | null

export function EditorWorkspace({ project, onBack, onSave }: { project: ProjectDraft; onBack: () => void; onSave: (project: ProjectDraft) => Promise<void> }) {
  const canvasRef = useRef<FabricCanvasHandle>(null)
  const imageInputRef = useRef<HTMLInputElement>(null)
  const projectIdRef = useRef(project.id)
  const [draft, setDraft] = useState(project)
  const [layers, setLayers] = useState<CanvasLayer[]>([])
  const [selectedLayer, setSelectedLayer] = useState<SelectedLayer | null>(null)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [isExitDialogOpen, setIsExitDialogOpen] = useState(false)
  const [panel, setPanel] = useState<Panel>(null)
  const [zoom, setZoom] = useState(100)
  const [draggedLayerId, setDraggedLayerId] = useState<string | null>(null)

  useEffect(() => {
    if (projectIdRef.current === project.id) return
    projectIdRef.current = project.id
    setDraft(project); setLayers([]); setSelectedLayer(null); setHasUnsavedChanges(false); setPanel(null)
  }, [project])

  function updateCanvas(content: Record<string, unknown>, background: string | undefined) {
    setDraft((current) => ({ ...current, background, content })); setHasUnsavedChanges(true)
  }
  function togglePanel(next: Panel) { setPanel((current) => current === next ? null : next) }
  function chooseImage() { imageInputRef.current?.click() }
  async function addImage(file?: File) {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return toast.error('Choisissez une image JPEG, PNG ou WebP.')
    if (file.size > maximumImageSize) return toast.error('Pour un calque, choisissez une image de 2 Mo maximum.')
    try { await canvasRef.current?.addImage(file) } catch (error) { toast.error(error instanceof Error ? error.message : 'Impossible d’ajouter cette image.') }
    finally { if (imageInputRef.current) imageInputRef.current.value = '' }
  }
  function addShape(shape: ShapeKind) { canvasRef.current?.addShape(shape) }
  function updateTextStyle(style: Parameters<FabricCanvasHandle['setActiveTextStyle']>[0]) { try { canvasRef.current?.setActiveTextStyle(style) } catch (error) { toast.error(error instanceof Error ? error.message : 'Sélectionnez un texte.') } }
  function updateFill(color: string) { try { canvasRef.current?.setActiveFill(color) } catch (error) { toast.error(error instanceof Error ? error.message : 'Sélectionnez un élément coloré.') } }
  function setFilter(filter: ImageFilter) { canvasRef.current?.setGlobalFilter(filter) }
  function crop() { try { canvasRef.current?.cropActiveImage() } catch (error) { toast.error(error instanceof Error ? error.message : 'Sélectionnez une image.') } }
  function setFormat(id: string) {
    const format = projectFormats.find((item) => item.id === id)
    if (!format) return
    canvasRef.current?.setFormat(format)
    setDraft((current) => ({ ...current, format }))
    setHasUnsavedChanges(true)
  }
  async function saveProject() {
    try {
      const dataUrl = canvasRef.current?.exportPng()
      const renderedImage = dataUrl ? await (await fetch(dataUrl)).blob() : undefined
      await onSave({ ...draft, renderedImage })
      setHasUnsavedChanges(false); toast.success('Projet et aperçu PNG enregistrés.'); return true
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Impossible d’enregistrer le projet.'); return false }
  }
  function requestExit() { if (hasUnsavedChanges) setIsExitDialogOpen(true); else onBack() }
  async function exportImage() {
    const dataUrl = canvasRef.current?.exportPng(); if (!dataUrl) return toast.error('Impossible d’exporter cette image.')
    const link = document.createElement('a'); link.href = dataUrl; link.download = `${draft.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'postframe'}.png`; link.click(); toast.success('Image exportée en PNG.')
  }
  function dropLayer(event: DragEvent<HTMLButtonElement>, index: number) { event.preventDefault(); if (draggedLayerId) canvasRef.current?.reorderLayer(draggedLayerId, index); setDraggedLayerId(null) }
  const selectedKind = selectedLayer?.kind

  return <div className="editor-shell">
    <header className="editor-topbar"><button type="button" className="editor-back" onClick={requestExit}>← Bibliothèque</button><div className="editor-project-name"><span>Projet</span><strong>{draft.name}</strong></div><EditorActionMenu onSave={async () => { await saveProject() }} onExport={async () => { await exportImage() }} onQuit={requestExit} /></header>
    <main className={`editor-layout ${panel ? 'has-panel' : ''}`}>
      <aside className="editor-tools" aria-label="Outils de création">
        <button type="button" onClick={chooseImage}><ImageSquare size={21}/><span>Image</span></button>
        <button type="button" onClick={() => canvasRef.current?.addText()}><TextT size={21}/><span>Texte</span></button>
        <button type="button" onClick={() => togglePanel('layers')} className={panel === 'layers' ? 'is-active' : ''}><StackSimple size={21}/><span>Calques</span></button>
        <button type="button" onClick={() => togglePanel('format')} className={panel === 'format' ? 'is-active' : ''}><Crop size={21}/><span>Format</span></button>
        <button type="button" onClick={() => togglePanel('filter')} className={panel === 'filter' ? 'is-active' : ''}><SlidersHorizontal size={21}/><span>Filtre</span></button>
        <label className="editor-color-tool"><Palette size={21}/><span>Fond</span><input type="color" aria-label="Couleur de fond" value={draft.background ?? '#ffffff'} onChange={(event) => canvasRef.current?.setBackground(event.target.value)} /></label>
        <input ref={imageInputRef} className="editor-file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void addImage(event.target.files?.[0])}/>
      </aside>
      {panel && <aside className="editor-inspector" aria-label="Réglages de l’éditeur">
        <div className="inspector-heading"><StackSimple size={20}/><h2>{panel === 'layers' ? 'Calques' : panel === 'format' ? 'Format' : 'Filtre global'}</h2><button className="icon-button" onClick={() => setPanel(null)} aria-label="Fermer le panneau"><X size={16}/></button></div>
        {panel === 'layers' && <>
          <div className="shape-actions"><span>Ajouter une forme</span><div><button onClick={() => addShape('rectangle')}>Carré</button><button onClick={() => addShape('circle')}>Cercle</button><button onClick={() => addShape('triangle')}>Triangle</button></div></div>
          <div className="layer-list" aria-label="Liste des calques">{layers.length ? layers.map((layer, index) => <button type="button" key={layer.id} draggable className={`layer-row ${selectedLayer?.id === layer.id ? 'is-selected' : ''}`} onDragStart={() => setDraggedLayerId(layer.id)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => dropLayer(event, index)} onClick={() => canvasRef.current?.selectLayer(layer.id)}>{layer.kind === 'text' ? <TextT size={16}/> : layer.kind === 'image' ? <ImageSquare size={16}/> : layer.kind === 'filter' ? <SlidersHorizontal size={16}/> : <Shapes size={16}/>}<span><strong>{layer.name}</strong><small>{layer.kind === 'filter' ? 'Effet global' : 'Glissez pour réordonner'}</small></span></button>) : <p className="inspector-hint">Ajoutez une image, un texte ou une forme.</p>}</div>
          {selectedLayer && <section className="inspector-section"><div className="layers-heading"><button type="button" className="inspector-delete" onClick={() => canvasRef.current?.removeActiveLayer()} aria-label="Supprimer le calque"><Trash size={16}/></button><h3>{selectedLayer.name}</h3></div>
            {selectedKind === 'text' && <div className="inspector-fields"><label><span>Police</span><select value={selectedLayer.fontFamily ?? 'Arial'} onChange={(event) => updateTextStyle({ fontFamily: event.target.value })}>{fonts.map((font) => <option key={font}>{font}</option>)}</select></label><div className="field-pair"><label><span>Taille</span><input type="number" min="12" max="360" value={Math.round(selectedLayer.fontSize ?? 32)} onChange={(event) => updateTextStyle({ fontSize: Number(event.target.value) || 32 })}/></label><label className="color-field"><span>Couleur</span><input type="color" value={selectedLayer.fill ?? '#1f1d1b'} onChange={(event) => updateTextStyle({ fill: event.target.value })}/></label></div><div className="style-actions"><button className={selectedLayer.fontWeight === 'bold' ? 'is-active' : ''} onClick={() => updateTextStyle({ fontWeight: selectedLayer.fontWeight === 'bold' ? 'normal' : 'bold' })}>G</button><button className={selectedLayer.fontStyle === 'italic' ? 'is-active' : ''} onClick={() => updateTextStyle({ fontStyle: selectedLayer.fontStyle === 'italic' ? 'normal' : 'italic' })}>I</button><button className={selectedLayer.underline ? 'is-active' : ''} onClick={() => updateTextStyle({ underline: !selectedLayer.underline })}>S</button></div><label><span>Alignement</span><select value={selectedLayer.textAlign ?? 'left'} onChange={(event) => updateTextStyle({ textAlign: event.target.value })}><option value="left">Gauche</option><option value="center">Centré</option><option value="right">Droite</option></select></label></div>}
            {selectedKind === 'shape' && <label className="color-field inspector-field"><span>Couleur</span><input type="color" value={selectedLayer.fill ?? '#e76b4d'} onChange={(event) => updateFill(event.target.value)}/></label>}
            {selectedKind === 'image' && <button className="crop-button" onClick={crop}><Crop size={16}/> Remplir et recadrer au format</button>}
          </section>}
        </>}
        {panel === 'format' && <div className="format-list">{projectFormats.filter((format) => ['square', 'portrait', 'story', 'landscape'].includes(format.id)).map((format) => <button className={draft.format.id === format.id ? 'is-active' : ''} key={format.id} onClick={() => setFormat(format.id)}><span className={`format-shape ${format.id}`}/><span><strong>{format.label}</strong><small>{format.width} × {format.height} px</small></span></button>)}</div>}
        {panel === 'filter' && <div className="filter-actions"><p className="inspector-hint">Le filtre devient un calque au-dessus de la composition.</p>{(['none', 'grayscale', 'sepia', 'brightness'] as ImageFilter[]).map((filter) => <button key={filter} onClick={() => setFilter(filter)}>{filter === 'none' ? 'Aucun filtre' : filter === 'grayscale' ? 'Monochrome' : filter === 'sepia' ? 'Sépia' : 'Lumière'}</button>)}</div>}
      </aside>}
      <section className="editor-stage" aria-label="Zone de composition"><div className="canvas-viewport"><div className="canvas-wrap" style={{ aspectRatio: `${draft.format.width} / ${draft.format.height}`, width: `${zoom}%` }}><FabricCanvas ref={canvasRef} project={project} onChange={updateCanvas} onLayersChange={setLayers} onSelectionChange={setSelectedLayer}/></div></div><label className="zoom-control"><span>Zoom {zoom}%</span><input type="range" min="35" max="150" value={zoom} onChange={(event) => setZoom(Number(event.target.value))}/></label></section>
    </main>
    {isExitDialogOpen && (
      <UnsavedChangesDialog projectName={draft.name} onClose={() => setIsExitDialogOpen(false)} onLeaveWithoutSaving={() => { setIsExitDialogOpen(false); onBack() }} onSaveAndLeave={async () => { if (await saveProject()) { setIsExitDialogOpen(false); onBack() } }}/>
    )}
  </div>
}
