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

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)
  const [projectDialogMode, setProjectDialogMode] = useState<ProjectDialogMode | null>(null)
  const [projects, setProjects] = useState<ProjectDraft[]>([])
  const [activeProject, setActiveProject] = useState<ProjectDraft | null>(null)
  const [path, setPath] = useState(() => window.location.pathname)
  const [projectPendingDeletion, setProjectPendingDeletion] = useState<ProjectDraft | null>(null)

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
    const match = path.match(/^\/projects\/(\d+)$/)
    if (!user || !match || activeProject?.id === match[1]) return
    void getProject(match[1]).then(setActiveProject).catch((error: unknown) => {
      toast.error(error instanceof Error ? error.message : 'Ce projet est introuvable.')
      navigate('/')
    })
  }, [activeProject?.id, path, user])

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

  if (loading) return <LoadingScreen />

  return (
    <>
      {user && activeProject && /^\/projects\/\d+$/.test(path) ? (
        <EditorWorkspace project={activeProject} onBack={() => { setActiveProject(null); navigate('/') }} onSave={saveProject} />
      ) : user ? (
        <Dashboard
          user={user}
          projects={projects}
          onLogout={handleLogout}
          onOpenProject={(project) => { setActiveProject(project); navigate(`/projects/${project.id}`) }}
          onOpenProjectDialog={(mode) => { setProjectDialogMode(mode); if (path !== '/projects/new') navigate('/projects/new') }}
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
      {projectDialogMode && (
        <ProjectDialog
          key={projectDialogMode}
          mode={projectDialogMode}
          onClose={() => setProjectDialogMode(null)}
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
      {user && path === '/projects/new' && !projectDialogMode && <ProjectDialog key="create" mode="create" onClose={() => navigate('/')} onModeChange={setProjectDialogMode} onCreate={async (project) => {
        const savedProject = await createProject(project)
        setProjects((currentProjects) => [savedProject, ...currentProjects])
        setActiveProject(savedProject)
        navigate(`/projects/${savedProject.id}`)
      }} />}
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
