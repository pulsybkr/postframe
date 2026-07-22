import { ArrowRight, MagicWand } from '@phosphor-icons/react'
import studioImage from '../assets/postframe-studio.png'
import { Brand } from '../components/Brand'
import type { AuthMode } from '../components/AuthDialog'

export function PublicHome({ onOpenAuth }: { onOpenAuth: (mode: AuthMode) => void }) {
  return (
    <div className="public-shell">
      <header className="topbar">
        <Brand />
        <div className="topbar-actions">
          <button className="text-button" type="button" onClick={() => onOpenAuth('login')}>Se connecter</button>
          <button className="primary-button compact" type="button" onClick={() => onOpenAuth('register')}>Créer un compte</button>
        </div>
      </header>
      <main className="public-main">
        <section className="welcome-copy">
          <p className="section-label">Postframe, votre atelier d’images</p>
          <h1>Des visuels qui restent à vous.</h1>
          <p className="welcome-text">Concevez des images pour vos réseaux, archivez chaque version et reprenez votre travail là où vous l’avez laissé.</p>
          <div className="welcome-actions">
            <button className="primary-button" type="button" onClick={() => onOpenAuth('register')}>
              Créer un projet <ArrowRight size={19} weight="bold" />
            </button>
            <button className="text-action" type="button" onClick={() => onOpenAuth('login')}>Ouvrir ma bibliothèque</button>
          </div>
        </section>
        <section className="studio-feature" aria-label="Aperçu de l’univers Postframe">
          <div className="studio-image-wrap">
            <img src={studioImage} alt="Compositions imprimées, papier et outils de direction artistique" />
          </div>
          <div className="studio-note">
            <MagicWand size={19} weight="duotone" aria-hidden="true" />
            <p>Un espace de composition, pas une bibliothèque de modèles jetables.</p>
          </div>
        </section>
      </main>
    </div>
  )
}
