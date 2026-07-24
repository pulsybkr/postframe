import { ArrowRight, ImageSquare, UploadSimple, X } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react'
import {
  deriveProjectName,
  projectFormats,
  type ProjectDraft,
  type ProjectFormat,
  type ProjectFormatId,
} from '../lib/projects'
import { Brand } from './Brand'
import { OperationLoader } from './OperationLoader'

export type ProjectDialogMode = 'create' | 'import'

const maximumImageSize = 10 * 1024 * 1024

function createCustomFormat(width: number, height: number): ProjectFormat {
  return {
    id: 'custom',
    label: 'Format libre',
    description: 'Dimensions personnalisées',
    width,
    height,
  }
}

export function ProjectDialog({
  mode,
  onClose,
  onModeChange,
  onCreate,
}: {
  mode: ProjectDialogMode
  onClose: () => void
  onModeChange: (mode: ProjectDialogMode) => void
  onCreate: (project: Omit<ProjectDraft, 'id'>) => Promise<void>
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('Nouveau projet')
  const [formatId, setFormatId] = useState<ProjectFormatId>('portrait')
  const [customWidth, setCustomWidth] = useState('1080')
  const [customHeight, setCustomHeight] = useState('1350')
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isImport = mode === 'import'

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  function changeMode(nextMode: ProjectDialogMode) {
    setError(null)
    onModeChange(nextMode)
  }

  async function selectImage(file?: File) {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choisissez une image JPEG, PNG ou WebP.')
      return
    }
    if (file.size > maximumImageSize) {
      setError('L’image dépasse la limite de 10 Mo.')
      return
    }

    const imageUrl = URL.createObjectURL(file)
    setError(null)
    setImporting(true)

    try {
      const dimensions = await readImageDimensions(imageUrl)
      await onCreate({
        name: deriveProjectName(file.name),
        format: {
          id: 'custom',
          label: 'Image importée',
          description: 'Dimensions de l’image source',
          width: dimensions.width,
          height: dimensions.height,
        },
        image: { name: file.name, url: imageUrl, file },
      })
      URL.revokeObjectURL(imageUrl)
    } catch (creationError) {
      URL.revokeObjectURL(imageUrl)
      setError(creationError instanceof Error ? creationError.message : 'Cette image ne peut pas être lue. Choisissez un autre fichier.')
      setImporting(false)
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    void selectImage(event.dataTransfer.files[0])
  }

  function getSelectedFormat(): ProjectFormat | null {
    if (formatId === 'custom') {
      const width = Number(customWidth)
      const height = Number(customHeight)
      if (!Number.isInteger(width) || !Number.isInteger(height) || width < 100 || height < 100) {
        setError('Indiquez des dimensions entières d’au moins 100 px.')
        return null
      }
      return createCustomFormat(width, height)
    }
    return projectFormats.find((format) => format.id === formatId) ?? null
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Donnez un nom à ce projet.')
      return
    }
    const format = getSelectedFormat()
    if (!format) return

    setImporting(true)
    try {
      await onCreate({
        name: trimmedName.slice(0, 60),
        format,
        background: '#ffffff',
        image: undefined,
      })
    } catch (creationError) {
      setError(creationError instanceof Error ? creationError.message : 'Impossible de créer ce projet.')
      setImporting(false)
    }
  }

  return (
    <dialog
      className="project-dialog"
      ref={dialogRef}
      onCancel={(event) => {
        if (importing) event.preventDefault()
        else onClose()
      }}
      onClose={onClose}
      aria-labelledby="project-dialog-title"
      aria-busy={importing}
    >
      <div className="dialog-topline">
        <Brand />
        <button className="icon-button" type="button" aria-label="Fermer" onClick={onClose} disabled={importing}><X size={20} weight="bold" /></button>
      </div>
      <div className="project-dialog-body">
        <div className="dialog-heading">
          <p className="section-label">Nouveau projet</p>
          <h2 id="project-dialog-title">{isImport ? 'Partir d’une image' : 'Choisir votre espace de travail'}</h2>
          <p>{isImport ? 'Déposez une image ou choisissez un fichier. Le projet s’ouvre immédiatement avec ses dimensions.' : 'Choisissez un format maintenant. Vous pourrez le modifier ensuite.'}</p>
        </div>
        <div className="project-tabs" role="tablist" aria-label="Méthode de création">
          <button type="button" role="tab" aria-selected={!isImport} className={!isImport ? 'is-active' : ''} onClick={() => changeMode('create')} disabled={importing}>Nouveau projet</button>
          <button type="button" role="tab" aria-selected={isImport} className={isImport ? 'is-active' : ''} onClick={() => changeMode('import')} disabled={importing}>Importer une image</button>
        </div>
        {isImport ? (
          <div className="project-form">
            <div
              className={`drop-zone ${importing ? 'is-loading' : ''}`}
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
              aria-busy={importing}
            >
              <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void selectImage(event.target.files?.[0])} />
              {importing ? (
                <>
                  <OperationLoader label="Import et création…" />
                  <span>L’image est envoyée et préparée pour l’éditeur.</span>
                </>
              ) : (
                <>
                  <span className="drop-zone-icon" aria-hidden="true"><UploadSimple size={24} /></span>
                  <strong>Déposez votre image ici</strong>
                  <span>JPEG, PNG ou WebP, jusqu’à 10 Mo</span>
                  <button type="button" className="secondary-button" onClick={() => inputRef.current?.click()}>Choisir un fichier</button>
                </>
              )}
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="button" className="text-button import-cancel" onClick={onClose} disabled={importing}>Annuler</button>
          </div>
        ) : (
          <form className="project-form" onSubmit={(event) => void handleSubmit(event)}>
            <fieldset className="format-fieldset">
              <legend>Format de départ</legend>
              <div className="format-picker">
                {projectFormats.map((format) => (
                  <label key={format.id} className={formatId === format.id ? 'is-selected' : ''}>
                    <input type="radio" name="format" value={format.id} checked={formatId === format.id} onChange={() => setFormatId(format.id)} />
                    <span className={`format-shape ${format.id}`} aria-hidden="true" />
                    <span><strong>{format.label}</strong><small>{format.description}</small><em>{format.width} × {format.height}</em></span>
                  </label>
                ))}
                <label className={formatId === 'custom' ? 'is-selected' : ''}>
                  <input type="radio" name="format" value="custom" checked={formatId === 'custom'} onChange={() => setFormatId('custom')} />
                  <span className="format-shape custom" aria-hidden="true"><ImageSquare size={17} /></span>
                  <span><strong>Format libre</strong><small>Vos propres dimensions</small><em>Personnalisé</em></span>
                </label>
              </div>
              {formatId === 'custom' && (
                <div className="dimension-inputs">
                  <label><span>Largeur</span><input type="number" min="100" value={customWidth} onChange={(event) => setCustomWidth(event.target.value)} /></label>
                  <span aria-hidden="true">×</span>
                  <label><span>Hauteur</span><input type="number" min="100" value={customHeight} onChange={(event) => setCustomHeight(event.target.value)} /></label>
                  <small>px</small>
                </div>
              )}
            </fieldset>
            <label className="project-name-field"><span>Nom du projet</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={60} required /><small>Maximum 60 caractères</small></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <div className="project-dialog-actions">
              <button type="button" className="text-button" onClick={onClose} disabled={importing}>Annuler</button>
              <button className="primary-button" type="submit" disabled={importing}>
                {importing ? <OperationLoader label="Création…" /> : <>Commencer le projet <ArrowRight size={18} weight="bold" /></>}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  )
}

function readImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight })
    image.onerror = reject
    image.src = url
  })
}
