import { Trash, X } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'
import type { ProjectDraft } from '../lib/projects'

export function DeleteProjectDialog({
  project,
  onClose,
  onConfirm,
}: {
  project: ProjectDraft
  onClose: () => void
  onConfirm: () => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog className="delete-project-dialog" ref={dialogRef} onCancel={onClose} onClose={onClose} aria-labelledby="delete-project-title">
      <button className="icon-button delete-dialog-close" type="button" aria-label="Fermer" onClick={onClose}><X size={20} weight="bold" /></button>
      <span className="delete-dialog-icon" aria-hidden="true"><Trash size={22} /></span>
      <h2 id="delete-project-title">Supprimer ce projet ?</h2>
      <p><strong>{project.name}</strong> sera retiré de votre bibliothèque. Cette action ne peut pas être annulée.</p>
      <div className="delete-dialog-actions">
        <button type="button" className="text-button" onClick={onClose}>Annuler</button>
        <button type="button" className="danger-button" onClick={onConfirm}>Supprimer le projet</button>
      </div>
    </dialog>
  )
}
