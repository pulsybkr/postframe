import { DownloadSimple, FloppyDisk, SignOut, SpinnerGap } from '@phosphor-icons/react'
import { useEffect, useId, useRef, useState } from 'react'
import { OperationLoader } from './OperationLoader'

type EditorActionMenuProps = {
  onExport: () => Promise<void>
  onQuit: () => void
  onSave: () => Promise<void>
}

export function EditorActionMenu({ onExport, onQuit, onSave }: EditorActionMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) setIsOpen(false)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  async function handleExport() {
    setIsExporting(true)
    try {
      await onExport()
      setIsOpen(false)
    } finally {
      setIsExporting(false)
    }
  }

  async function handleSave() {
    setIsSaving(true)
    try {
      await onSave()
      setIsOpen(false)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="editor-actions" ref={menuRef}>
      <button
        type="button"
        className="secondary-button editor-actions-trigger"
        aria-controls={menuId}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => setIsOpen((open) => !open)}
        disabled={isSaving || isExporting}
      >
        {isSaving
          ? <OperationLoader label="Enregistrement…" />
          : isExporting
            ? <OperationLoader label="Export…" />
            : 'Actions'}
      </button>
      {isOpen && (
        <div className="editor-actions-menu" id={menuId} role="menu" aria-label="Actions du projet">
          <button type="button" role="menuitem" disabled={isSaving || isExporting} onClick={() => void handleSave()}>
            {isSaving ? <SpinnerGap className="editor-action-spinner" size={18} /> : <FloppyDisk size={18} weight="regular" />}
            <span><strong>Enregistrer le projet</strong><small>{isSaving ? 'enregistrement en cours' : 'Conserver vos modifications'}</small></span>
          </button>
          <button type="button" role="menuitem" disabled={isExporting || isSaving} onClick={() => void handleExport()}>
            {isExporting ? <SpinnerGap className="editor-action-spinner" size={18} /> : <DownloadSimple size={18} weight="regular" />}
            <span><strong>Exporter l’image</strong><small>PNG, {isExporting ? 'préparation en cours' : 'prêt à télécharger'}</small></span>
          </button>
          <div className="editor-menu-separator" role="separator" />
          <button type="button" role="menuitem" className="editor-quit-action" onClick={() => { onQuit(); setIsOpen(false) }}>
            <SignOut size={18} weight="regular" />
            <span><strong>Quitter l’éditeur</strong><small>Revenir à votre galerie</small></span>
          </button>
        </div>
      )}
    </div>
  )
}
