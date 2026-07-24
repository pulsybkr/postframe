import { DotsThree, DownloadSimple, FolderOpen, ImageSquare, PencilSimple, Plus, Trash, X } from '@phosphor-icons/react'
import { useState, type FormEvent } from 'react'
import { toast } from 'react-hot-toast'
import { AccountMenu } from '../components/AccountMenu'
import { Brand } from '../components/Brand'
import { OperationLoader } from '../components/OperationLoader'
import type { User } from '../lib/api'
import type { ProjectDraft } from '../lib/projects'
import type { ProjectDialogMode } from '../components/ProjectDialog'

export function Dashboard({
  user,
  onLogout,
  projects,
  onOpenProjectDialog,
  onRename,
  onRequestDelete,
}: {
  user: User
  onLogout: () => Promise<void>
  projects: ProjectDraft[]
  onOpenProjectDialog: (mode: ProjectDialogMode) => void
  onRename: (project: ProjectDraft, name: string) => Promise<void>
  onRequestDelete: (project: ProjectDraft) => void
}) {
  const [renamingProject, setRenamingProject] = useState<ProjectDraft | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [isRenaming, setIsRenaming] = useState(false)
  const [downloadingProjectId, setDownloadingProjectId] = useState<string | null>(null)

  async function handleLogout() {
    try {
      await onLogout()
      toast.success('Vous êtes déconnecté.')
    } catch {
      toast.error('La déconnexion a échoué. Réessayez.')
    }
  }

  function startRename(project: ProjectDraft) {
    setRenamingProject(project)
    setRenameValue(project.name)
  }

  async function renameProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!renamingProject || !renameValue.trim()) return
    setIsRenaming(true)
    try {
      await onRename(renamingProject, renameValue.trim().slice(0, 60))
      setRenamingProject(null)
      toast.success('Projet renommé.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible de renommer ce projet.')
    } finally {
      setIsRenaming(false)
    }
  }

  async function downloadProject(project: ProjectDraft) {
    if (!project.renderedImageUrl) return toast.error('Enregistrez d’abord le projet pour générer son PNG.')
    setDownloadingProjectId(project.id)
    try {
      const response = await fetch(project.renderedImageUrl)
      if (!response.ok) throw new Error()
      const url = URL.createObjectURL(await response.blob())
      const link = document.createElement('a')
      link.href = url
      link.download = `${project.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'postframe'}.png`
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      toast.error('Impossible de télécharger ce PNG.')
    } finally {
      setDownloadingProjectId(null)
    }
  }

  return (
    <div className="dashboard-shell">
      <header className="topbar dashboard-topbar">
        <Brand />
        <nav aria-label="Navigation principale"><a className="nav-link is-current" href="#gallery">Ma galerie</a></nav>
        <div className="account-area"><AccountMenu user={user} onLogout={handleLogout} /></div>
      </header>
      <main className="dashboard-main" id="gallery">
        <div className="library-heading">
          <div>
            <p className="section-label">Votre galerie</p>
            <h1>Bonjour, {user.first_name}.</h1>
            <p>Vos images, vos projets et les versions à reprendre.</p>
          </div>
          <div className="library-actions">
            <button className="secondary-button" type="button" onClick={() => onOpenProjectDialog('import')}><ImageSquare size={19} />Importer une image</button>
            <button className="primary-button" type="button" onClick={() => onOpenProjectDialog('create')}><Plus size={19} weight="bold" />Nouveau projet</button>
          </div>
        </div>
        <section className="project-section" aria-labelledby="gallery-title">
          <div className="project-section-heading"><h2 id="gallery-title">Ma galerie</h2><span>{projects.length} projet{projects.length > 1 ? 's' : ''}</span></div>
          {projects.length === 0 ? (
            <div className="empty-library">
              <span className="empty-icon" aria-hidden="true"><FolderOpen size={27} /></span>
              <h3>La page est encore blanche</h3>
              <p>Commencez avec un format vide ou avec une image de votre ordinateur.</p>
              <div className="empty-actions">
                <button className="primary-button" type="button" onClick={() => onOpenProjectDialog('create')}><Plus size={18} weight="bold" />Nouveau projet</button>
                <button className="text-action" type="button" onClick={() => onOpenProjectDialog('import')}>Importer une image</button>
              </div>
            </div>
          ) : (
            <div className="project-grid">
              {projects.map((project) => (
                <article key={project.id} className="project-card">
                  <a className="project-card-main" href={`/projects/${encodeURIComponent(project.id)}`} aria-label={`Ouvrir ${project.name}`}>
                    <span className="project-card-preview">
                    {(project.renderedImageUrl ?? project.image?.url) && <img src={project.renderedImageUrl ?? project.image?.url} alt="" />}
                    </span>
                    <span className="project-card-copy"><strong>{project.name}</strong><small>{project.format.width} × {project.format.height} px</small></span>
                  </a>
                  <details className="project-card-menu">
                    <summary aria-label={`Actions pour ${project.name}`}><DotsThree size={19} weight="bold" /></summary>
                    <div>
                      <button type="button" onClick={() => startRename(project)}><PencilSimple size={16} />Renommer</button>
                      <button type="button" onClick={() => void downloadProject(project)} disabled={!project.renderedImageUrl || downloadingProjectId === project.id}>
                        {downloadingProjectId === project.id ? <OperationLoader label="Téléchargement…" /> : <><DownloadSimple size={16} />Télécharger</>}
                      </button>
                      <button type="button" className="is-danger" onClick={() => onRequestDelete(project)}><Trash size={16} />Supprimer</button>
                    </div>
                  </details>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
      {renamingProject && (
        <div className="rename-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setRenamingProject(null) }}>
          <form className="rename-dialog" role="dialog" aria-modal="true" aria-labelledby="rename-title" onSubmit={(event) => void renameProject(event)}>
            <button type="button" className="icon-button rename-dialog-close" onClick={() => setRenamingProject(null)} aria-label="Fermer"><X size={17} /></button>
            <p className="section-label">Nom du projet</p>
            <h2 id="rename-title">Renommer</h2>
            <label><span>Nouveau nom</span><input autoFocus maxLength={60} value={renameValue} onChange={(event) => setRenameValue(event.target.value)} /></label>
            <div>
              <button type="button" className="text-button" onClick={() => setRenamingProject(null)}>Annuler</button>
              <button type="submit" className="primary-button" disabled={isRenaming || !renameValue.trim()}>{isRenaming ? 'Enregistrement…' : 'Enregistrer'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
