import type { FabricCanvasHandle, SelectedLayer } from '../FabricCanvas'
import { fonts } from './config'

type Props = {
  selection: SelectedLayer
  onChange: (style: Parameters<FabricCanvasHandle['setActiveTextStyle']>[0]) => void
}

export function TextControls({ onChange, selection }: Props) {
  return (
    <div className="inspector-fields text-properties">
      <label><span>Police</span><select value={selection.fontFamily ?? 'Arial'} onChange={(event) => onChange({ fontFamily: event.target.value })}>{fonts.map((font) => <option key={font}>{font}</option>)}</select></label>
      <div className="field-pair">
        <label><span>Taille</span><input type="number" min="8" max="500" value={Math.round(selection.fontSize ?? 32)} onChange={(event) => onChange({ fontSize: Number(event.target.value) || 32 })} /></label>
        <label className="color-field"><span>Couleur</span><input type="color" value={selection.fill ?? '#1f1d1b'} onChange={(event) => onChange({ fill: event.target.value })} /></label>
      </div>
      <div className="style-actions" aria-label="Style du texte">
        <button className={selection.fontWeight === 'bold' ? 'is-active' : ''} onClick={() => onChange({ fontWeight: selection.fontWeight === 'bold' ? 'normal' : 'bold' })}>G</button>
        <button className={selection.fontStyle === 'italic' ? 'is-active' : ''} onClick={() => onChange({ fontStyle: selection.fontStyle === 'italic' ? 'normal' : 'italic' })}>I</button>
        <button className={selection.underline ? 'is-active' : ''} onClick={() => onChange({ underline: !selection.underline })}>S</button>
      </div>
      <label>
        <span>Alignement</span>
        <select value={selection.textAlign ?? 'center'} onChange={(event) => onChange({ textAlign: event.target.value })}>
          <option value="left">Gauche</option><option value="center">Centré</option><option value="right">Droite</option><option value="justify">Justifié</option>
        </select>
      </label>
      <div className="field-pair">
        <label><span>Interligne</span><input type="number" min="0.5" max="3" step="0.05" value={Number((selection.lineHeight ?? 1.16).toFixed(2))} onChange={(event) => onChange({ lineHeight: Number(event.target.value) || 1.16 })} /></label>
        <label><span>Espacement</span><input type="number" min="-200" max="1000" step="10" value={Math.round(selection.charSpacing ?? 0)} onChange={(event) => onChange({ charSpacing: Number(event.target.value) || 0 })} /></label>
      </div>
      <div className="field-pair">
        <label><span>Contour</span><input type="number" min="0" max="40" value={Math.round(selection.strokeWidth ?? 0)} onChange={(event) => onChange({ stroke: selection.stroke ?? '#000000', strokeWidth: Number(event.target.value) || 0 })} /></label>
        <label className="color-field"><span>Couleur contour</span><input type="color" value={selection.stroke ?? '#000000'} onChange={(event) => onChange({ stroke: event.target.value })} /></label>
      </div>
      <label><span>Opacité</span><input type="range" min="0" max="100" value={Math.round((selection.opacity ?? 1) * 100)} onChange={(event) => onChange({ opacity: Number(event.target.value) / 100 })} /></label>
    </div>
  )
}
