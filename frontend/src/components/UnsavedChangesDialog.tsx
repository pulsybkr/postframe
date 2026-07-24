import { FloppyDisk, WarningCircle, X } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { OperationLoader } from './OperationLoader'

type UnsavedChangesDialogProps = {
  onClose: () => void
  onLeaveWithoutSaving: () => void
  onSaveAndLeave: () => Promise<void>
  projectName: string
}

export function UnsavedChangesDialog({ onClose, onLeaveWithoutSaving, onSaveAndLeave, projectName }: UnsavedChangesDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  async function saveAndLeave() {
    setIsSaving(true)
    try {
      await onSaveAndLeave()
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <dialog className="unsaved-changes-dialog" ref={dialogRef} onCancel={(event) => { if (isSaving) event.preventDefault(); else onClose() }} onClose={onClose} aria-labelledby="unsaved-changes-title" aria-busy={isSaving}>
      <button className="icon-button unsaved-dialog-close" type="button" aria-label="Fermer" onClick={onClose} disabled={isSaving}><X size={20} weight="bold" /></button>
      <span className="unsaved-dialog-icon" aria-hidden="true"><WarningCircle size={23} weight="fill" /></span>
      <h2 id="unsaved-changes-title">Quitter sans enregistrer ?</h2>
      <p>Les modifications apportées à <strong>{projectName}</strong> ne sont pas encore enregistrées.</p>
      <div className="unsaved-dialog-actions">
        <button type="button" className="text-button" onClick={onClose} disabled={isSaving}>Continuer à modifier</button>
        <button type="button" className="secondary-button" onClick={onLeaveWithoutSaving} disabled={isSaving}>Quitter sans enregistrer</button>
        <button type="button" className="primary-button" onClick={() => void saveAndLeave()} disabled={isSaving}>
          {isSaving ? <OperationLoader label="Enregistrement…" /> : <><FloppyDisk size={17} /> Enregistrer et quitter</>}
        </button>
      </div>
    </dialog>
  )
}
