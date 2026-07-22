import { FloppyDisk, WarningCircle, X } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'

type UnsavedChangesDialogProps = {
  onClose: () => void
  onLeaveWithoutSaving: () => void
  onSaveAndLeave: () => void
  projectName: string
}

export function UnsavedChangesDialog({ onClose, onLeaveWithoutSaving, onSaveAndLeave, projectName }: UnsavedChangesDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog className="unsaved-changes-dialog" ref={dialogRef} onCancel={onClose} onClose={onClose} aria-labelledby="unsaved-changes-title">
      <button className="icon-button unsaved-dialog-close" type="button" aria-label="Fermer" onClick={onClose}><X size={20} weight="bold" /></button>
      <span className="unsaved-dialog-icon" aria-hidden="true"><WarningCircle size={23} weight="fill" /></span>
      <h2 id="unsaved-changes-title">Quitter sans enregistrer ?</h2>
      <p>Les modifications apportées à <strong>{projectName}</strong> ne sont pas encore enregistrées.</p>
      <div className="unsaved-dialog-actions">
        <button type="button" className="text-button" onClick={onClose}>Continuer à modifier</button>
        <button type="button" className="secondary-button" onClick={onLeaveWithoutSaving}>Quitter sans enregistrer</button>
        <button type="button" className="primary-button" onClick={onSaveAndLeave}><FloppyDisk size={17} /> Enregistrer et quitter</button>
      </div>
    </dialog>
  )
}
