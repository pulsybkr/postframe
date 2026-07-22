import { FolderOpen, Plus } from '@phosphor-icons/react'
import { toast } from 'react-hot-toast'
import { AccountMenu } from '../components/AccountMenu'
import { Brand } from '../components/Brand'
import type { User } from '../lib/api'

export function Dashboard({
  user,
  onLogout,
}: {
  user: User
  onLogout: () => Promise<void>
}) {
  async function handleLogout() {
    try {
      await onLogout()
      toast.success('Vous êtes déconnecté.')
    } catch {
      toast.error('La déconnexion a échoué. Réessayez.')
    }
  }

  function announceEditor() {
    toast('L’éditeur arrive dans la prochaine étape du projet.')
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
          <button className="primary-button" type="button" onClick={announceEditor}><Plus size={19} weight="bold" />Nouveau projet</button>
        </div>
        <section className="project-section" aria-labelledby="projects-title">
          <div className="project-section-heading"><h2 id="projects-title">Mes projets</h2><span>0 projet</span></div>
          <div className="empty-library">
            <span className="empty-icon" aria-hidden="true"><FolderOpen size={27} /></span>
            <h3>La page est encore blanche</h3>
            <p>Créez votre premier projet. Il apparaîtra ici avec son aperçu et sa dernière modification.</p>
            <button className="secondary-button" type="button" onClick={announceEditor}><Plus size={18} weight="bold" />Créer mon premier projet</button>
          </div>
        </section>
      </main>
    </div>
  )
}
