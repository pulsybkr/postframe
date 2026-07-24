import { Crop, Faders, ImageSquare, Palette, SlidersHorizontal, StackSimple, TextT } from '@phosphor-icons/react'
import type { ChangeEvent, RefObject } from 'react'
import type { EditorPanel } from './config'

type Props = {
  background: string
  imageInputRef: RefObject<HTMLInputElement | null>
  onBackgroundChange: (color: string) => void
  onImageChange: (file?: File) => void
  onTogglePanel: (panel: EditorPanel) => void
  panel: EditorPanel
}

export function EditorToolbar({ background, imageInputRef, onBackgroundChange, onImageChange, onTogglePanel, panel }: Props) {
  const handleImage = (event: ChangeEvent<HTMLInputElement>) => onImageChange(event.target.files?.[0])

  return (
    <aside className="editor-tools" aria-label="Outils de création">
      <button type="button" onClick={() => imageInputRef.current?.click()}><ImageSquare size={21} /><span>Image</span></button>
      <button type="button" onClick={() => onTogglePanel('text')} className={panel === 'text' ? 'is-active' : ''}><TextT size={21} /><span>Texte</span></button>
      <button type="button" onClick={() => onTogglePanel('settings')} className={panel === 'settings' ? 'is-active' : ''}><Faders size={21} /><span>Réglages</span></button>
      <button type="button" onClick={() => onTogglePanel('layers')} className={panel === 'layers' ? 'is-active' : ''}><StackSimple size={21} /><span>Calques</span></button>
      <button type="button" onClick={() => onTogglePanel('format')} className={panel === 'format' ? 'is-active' : ''}><Crop size={21} /><span>Format</span></button>
      <button type="button" onClick={() => onTogglePanel('filter')} className={panel === 'filter' ? 'is-active' : ''}><SlidersHorizontal size={21} /><span>Filtre</span></button>
      <label className="editor-color-tool">
        <Palette size={21} /><span>Fond</span>
        <input type="color" aria-label="Couleur de fond" value={background} onChange={(event) => onBackgroundChange(event.target.value)} />
      </label>
      <input ref={imageInputRef} className="editor-file-input" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImage} />
    </aside>
  )
}
