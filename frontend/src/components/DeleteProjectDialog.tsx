import { Trash, X } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import type { ProjectDraft } from '../lib/projects'

export function DeleteProjectDialog({
  project,
  onClose,
  onConfirm,
}: {
  project: ProjectDraft
  onClose: () => void
  onConfirm: () => Promise<void>
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  async function handleConfirm() {
    setIsDeleting(true)
    try {
      await onConfirm()
    } catch {
      // The parent displays the API error in a toast and keeps the dialog open.
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <dialog className="delete-project-dialog" ref={dialogRef} onCancel={onClose} onClose={onClose} aria-labelledby="delete-project-title">
      <button className="icon-button delete-dialog-close" type="button" aria-label="Fermer" onClick={onClose}><X size={20} weight="bold" /></button>
      <span className="delete-dialog-icon" aria-hidden="true"><Trash size={22} /></span>
      <h2 id="delete-project-title">Supprimer ce projet ?</h2>
      <p><strong>{project.name}</strong> sera retiré de votre bibliothèque. Cette action ne peut pas être annulée.</p>
      <div className="delete-dialog-actions">
        <button type="button" className="text-button" onClick={onClose} disabled={isDeleting}>Annuler</button>
        <button type="button" className="danger-button" onClick={() => void handleConfirm()} disabled={isDeleting}>{isDeleting ? 'Suppression…' : 'Supprimer le projet'}</button>
      </div>
    </dialog>
  )
}
