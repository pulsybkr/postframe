import { FolderOpen, ImageSquare, Plus, Trash } from '@phosphor-icons/react'
import { toast } from 'react-hot-toast'
import { AccountMenu } from '../components/AccountMenu'
import { Brand } from '../components/Brand'
import type { User } from '../lib/api'
import type { ProjectDraft } from '../lib/projects'
import type { ProjectDialogMode } from '../components/ProjectDialog'

export function Dashboard({
  user,
  onLogout,
  projects,
  onOpenProject,
  onOpenProjectDialog,
  onRequestDelete,
}: {
  user: User
  onLogout: () => Promise<void>
  projects: ProjectDraft[]
  onOpenProject: (project: ProjectDraft) => void
  onOpenProjectDialog: (mode: ProjectDialogMode) => void
  onRequestDelete: (project: ProjectDraft) => void
}) {
  async function handleLogout() {
    try {
      await onLogout()
      toast.success('Vous êtes déconnecté.')
    } catch {
      toast.error('La déconnexion a échoué. Réessayez.')
    }
  }

  return (
    <div className="dashboard-shell">
      <header className="topbar dashboard-topbar">
        <Brand />
        <nav aria-label="Navigation principale"><a className="nav-link is-current" href="#projects">Mes projets</a></nav>
        <div className="account-area"><AccountMenu user={user} onLogout={handleLogout} /></div>
      </header>
      <main className="dashboard-main" id="projects">
        <div className="library-heading">
          <div>
            <p className="section-label">Votre bibliothèque</p>
            <h1>Bonjour, {user.first_name}.</h1>
            <p>Vos images, vos projets et les versions à reprendre.</p>
          </div>
          <div className="library-actions">
            <button className="secondary-button" type="button" onClick={() => onOpenProjectDialog('import')}><ImageSquare size={19} />Importer une image</button>
            <button className="primary-button" type="button" onClick={() => onOpenProjectDialog('create')}><Plus size={19} weight="bold" />Nouveau projet</button>
          </div>
        </div>
        <section className="project-section" aria-labelledby="projects-title">
          <div className="project-section-heading"><h2 id="projects-title">Mes projets</h2><span>{projects.length} projet{projects.length > 1 ? 's' : ''}</span></div>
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
                  <button type="button" className="project-card-main" onClick={() => onOpenProject(project)} aria-label={`Ouvrir ${project.name}`}>
                    <span className="project-card-preview">
                    {(project.renderedImageUrl ?? project.image?.url) && <img src={project.renderedImageUrl ?? project.image?.url} alt="" />}
                    </span>
                    <span className="project-card-copy"><strong>{project.name}</strong><small>{project.format.width} × {project.format.height} px</small></span>
                  </button>
                  <button type="button" className="project-delete-button" onClick={() => onRequestDelete(project)} aria-label={`Supprimer ${project.name}`} title="Supprimer le projet"><Trash size={17} /></button>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
