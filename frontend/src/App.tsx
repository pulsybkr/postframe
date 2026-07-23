import { useEffect, useState } from 'react'
import { toast } from 'react-hot-toast'
import { AppToaster } from './components/AppToaster'
import { AuthDialog, type AuthMode } from './components/AuthDialog'
import { Brand } from './components/Brand'
import { DeleteProjectDialog } from './components/DeleteProjectDialog'
import { ProjectDialog, type ProjectDialogMode } from './components/ProjectDialog'
import {
  createProject,
  deleteProject as deleteRemoteProject,
  getCurrentUser,
  getProject,
  getProjects,
  logout,
  updateProject,
  type User,
} from './lib/api'
import type { ProjectDraft } from './lib/projects'
import { Dashboard } from './pages/Dashboard'
import { EditorWorkspace } from './pages/EditorWorkspace'
import { PublicHome } from './pages/PublicHome'
import './App.css'

function LoadingScreen() {
  return (
    <div className="loading-screen" role="status" aria-label="Chargement de votre espace">
      <Brand />
      <div className="loading-line" />
    </div>
  )
}

function NotFound({ onBack }: { onBack: () => void }) {
  return (
    <main className="not-found">
      <Brand />
      <p className="section-label">Erreur 404</p>
      <h1>Cette page n’existe pas.</h1>
      <button type="button" className="primary-button" onClick={onBack}>Retour à la galerie</button>
    </main>
  )
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)
  const [projectDialogMode, setProjectDialogMode] = useState<ProjectDialogMode | null>(null)
  const [projects, setProjects] = useState<ProjectDraft[]>([])
  const [activeProject, setActiveProject] = useState<ProjectDraft | null>(null)
  const [path, setPath] = useState(() => window.location.pathname)
  const [projectPendingDeletion, setProjectPendingDeletion] = useState<ProjectDraft | null>(null)
  const projectRouteId = path === '/projects/new'
    ? undefined
    : path.match(/^\/projects\/([A-Za-z0-9]+)$/)?.[1]
  const isKnownAuthenticatedRoute = path === '/' || path === '/projects/new' || Boolean(projectRouteId)

  useEffect(() => {
    async function restoreSession() {
      try {
        const sessionUser = await getCurrentUser()
        setUser(sessionUser)
        if (sessionUser) setProjects(await getProjects())
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Impossible de charger votre session.')
      } finally {
        setLoading(false)
      }
    }

    void restoreSession()
  }, [])

  useEffect(() => {
    const onPopState = () => setPath(window.location.pathname)
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  function navigate(nextPath: string) {
    if (window.location.pathname !== nextPath) window.history.pushState({}, '', nextPath)
    setPath(nextPath)
  }

  useEffect(() => {
    if (!user || !projectRouteId || activeProject?.id === projectRouteId) return
    void getProject(projectRouteId).then(setActiveProject).catch((error: unknown) => {
      toast.error(error instanceof Error ? error.message : 'Ce projet est introuvable.')
      navigate('/')
    })
  }, [activeProject?.id, projectRouteId, user])

  async function handleLogout() {
    await logout()
    setUser(null)
    setProjects([])
    setActiveProject(null)
    navigate('/')
  }

  async function deleteProject() {
    if (!projectPendingDeletion) return
    try {
      const deletedProject = projectPendingDeletion
      await deleteRemoteProject(deletedProject.id)
      setProjects((currentProjects) => currentProjects.filter((project) => project.id !== deletedProject.id))
      setProjectPendingDeletion(null)
      toast.success('Projet supprimé.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Impossible de supprimer ce projet.')
      throw error
    }
  }

  async function saveProject(project: ProjectDraft) {
    const savedProject = await updateProject(project)
    setProjects((currentProjects) => currentProjects.map((currentProject) => currentProject.id === savedProject.id ? savedProject : currentProject))
    setActiveProject(savedProject)
  }

  async function renameProject(project: ProjectDraft, name: string) {
    const savedProject = await updateProject({ ...project, name })
    setProjects((currentProjects) => currentProjects.map((currentProject) => currentProject.id === savedProject.id ? savedProject : currentProject))
    if (activeProject?.id === savedProject.id) setActiveProject(savedProject)
  }

  if (loading) return <LoadingScreen />

  return (
    <>
      {user && activeProject && activeProject.id === projectRouteId ? (
        <EditorWorkspace project={activeProject} onBack={() => { setActiveProject(null); navigate('/') }} onSave={saveProject} />
      ) : user && projectRouteId ? (
        <LoadingScreen />
      ) : user && !isKnownAuthenticatedRoute ? (
        <NotFound onBack={() => navigate('/')} />
      ) : user ? (
        <Dashboard
          user={user}
          projects={projects}
          onLogout={handleLogout}
          onOpenProjectDialog={(mode) => { setProjectDialogMode(mode); if (path !== '/projects/new') navigate('/projects/new') }}
          onRename={renameProject}
          onRequestDelete={setProjectPendingDeletion}
        />
      ) : (
        <PublicHome onOpenAuth={setAuthMode} />
      )}
      {authMode && (
        <AuthDialog
          key={authMode}
          mode={authMode}
          onClose={() => setAuthMode(null)}
          onModeChange={setAuthMode}
          onAuthenticated={(authenticatedUser) => {
            setUser(authenticatedUser)
            setAuthMode(null)
            void getProjects().then(setProjects).catch((error: unknown) => {
              toast.error(error instanceof Error ? error.message : 'Impossible de charger vos projets.')
            })
          }}
        />
      )}
      {user && path === '/projects/new' && (
        <ProjectDialog
          key={projectDialogMode ?? 'create'}
          mode={projectDialogMode ?? 'create'}
          onClose={() => { setProjectDialogMode(null); navigate('/') }}
          onModeChange={setProjectDialogMode}
          onCreate={async (project) => {
            const savedProject = await createProject(project)
            setProjects((currentProjects) => [savedProject, ...currentProjects])
            setActiveProject(savedProject)
            setProjectDialogMode(null)
            navigate(`/projects/${savedProject.id}`)
            toast.success('Projet créé. Vous pouvez commencer à composer.')
          }}
        />
      )}
      {projectPendingDeletion && (
        <DeleteProjectDialog
          project={projectPendingDeletion}
          onClose={() => setProjectPendingDeletion(null)}
          onConfirm={deleteProject}
        />
      )}
      {!authMode && <AppToaster />}
    </>
  )
}

export default App
