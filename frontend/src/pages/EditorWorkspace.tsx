import { ArrowLeft, ImageSquare, Palette, TextT, Shapes, StackSimple, UploadSimple } from '@phosphor-icons/react'
import { useState } from 'react'
import { toast } from 'react-hot-toast'
import { EditorActionMenu } from '../components/EditorActionMenu'
import { UnsavedChangesDialog } from '../components/UnsavedChangesDialog'
import type { ProjectDraft } from '../lib/projects'

const tools = [
  { label: 'Image', icon: ImageSquare },
  { label: 'Texte', icon: TextT },
  { label: 'Éléments', icon: Shapes },
  { label: 'Fond', icon: Palette },
]

export function EditorWorkspace({ project, onBack, onSave }: { project: ProjectDraft; onBack: () => void; onSave: (project: ProjectDraft) => Promise<void> }) {
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(true)
  const [isExitDialogOpen, setIsExitDialogOpen] = useState(false)

  function announceTool(label: string) {
    toast(`${label} sera disponible dans la prochaine étape de l’éditeur.`)
  }

  async function saveProject() {
    try {
      await onSave(project)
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
      const canvas = document.createElement('canvas')
      canvas.width = project.format.width
      canvas.height = project.format.height
      const context = canvas.getContext('2d')

      if (!context) throw new Error('canvas-unavailable')

      if (project.background) {
        context.fillStyle = project.background
        context.fillRect(0, 0, canvas.width, canvas.height)
      }

      if (project.image) {
        const image = new Image()
        image.src = project.image.url
        await image.decode()

        const scale = Math.min(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight)
        const width = image.naturalWidth * scale
        const height = image.naturalHeight * scale
        context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height)
      }

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
      if (!blob) throw new Error('blob-unavailable')

      const link = document.createElement('a')
      const objectUrl = URL.createObjectURL(blob)
      link.href = objectUrl
      link.download = `${project.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'postframe'}.png`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0)
      toast.success('Image exportée en PNG.')
    } catch {
      toast.error('Impossible d’exporter cette image pour le moment.')
    }
  }

  return (
    <div className="editor-shell">
      <header className="editor-topbar">
        <button type="button" className="editor-back" onClick={requestExit}><ArrowLeft size={18} /> Bibliothèque</button>
        <div className="editor-project-name"><span>Projet</span><strong>{project.name}</strong></div>
        <EditorActionMenu onSave={async () => { await saveProject() }} onExport={exportImage} onQuit={requestExit} />
      </header>
      <main className="editor-layout">
        <aside className="editor-tools" aria-label="Outils de création">
          {tools.map(({ label, icon: Icon }) => (
            <button key={label} type="button" onClick={() => announceTool(label)}><Icon size={21} /><span>{label}</span></button>
          ))}
          <button type="button" onClick={() => announceTool('Import')}><UploadSimple size={21} /><span>Import</span></button>
        </aside>
        <section className="editor-stage" aria-label="Zone de composition">
          <div className="canvas-wrap">
            <div className={`editor-canvas ${project.background ? 'has-background' : 'no-background'}`} style={{ aspectRatio: `${project.format.width} / ${project.format.height}` }}>
              {project.image && <img src={project.image.url} alt="Image du projet" />}
              {!project.image && <span className="canvas-empty">Fond blanc</span>}
            </div>
          </div>
        </section>
        <aside className="editor-inspector" aria-label="Informations du projet">
          <div className="inspector-heading"><StackSimple size={20} /><h2>Projet</h2></div>
          <dl>
            <div><dt>Format</dt><dd>{project.format.label}</dd></div>
            <div><dt>Dimensions</dt><dd>{project.format.width} × {project.format.height} px</dd></div>
            {project.background && <div><dt>Fond</dt><dd><span className="background-swatch" aria-hidden="true" /> Blanc</dd></div>}
          </dl>
          <div className="layers-heading"><h3>Calques</h3><span>{Number(Boolean(project.background)) + Number(Boolean(project.image))}</span></div>
          {project.background && <div className="layer-row"><span className="background-swatch" aria-hidden="true" /><div><strong>Arrière-plan</strong><small>Fond blanc</small></div></div>}
          {project.image && <div className="layer-row"><ImageSquare size={17} /><div><strong>{project.image.name}</strong><small>Image importée</small></div></div>}
        </aside>
      </main>
      {isExitDialogOpen && <UnsavedChangesDialog projectName={project.name} onClose={() => setIsExitDialogOpen(false)} onLeaveWithoutSaving={leaveWithoutSaving} onSaveAndLeave={saveAndLeave} />}
    </div>
  )
}
