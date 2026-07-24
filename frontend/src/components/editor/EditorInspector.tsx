import { Crop, Faders, ImageSquare, Shapes, SlidersHorizontal, StackSimple, TextT, X } from '@phosphor-icons/react'
import type { DragEvent } from 'react'
import { projectFormats, type ProjectDraft } from '../../lib/projects'
import type {
  CanvasAdjustments,
  CanvasLayer,
  FabricCanvasHandle,
  ImageFilter,
  SelectedLayer,
  TextPreset,
} from '../FabricCanvas'
import { adjustmentControls, filterOptions, filterPreviewCss, shapes, textPresets, type EditorPanel } from './config'
import { ImageControls } from './ImageControls'
import { LayerPanel } from './LayerPanel'
import { TextControls } from './TextControls'

type Props = {
  activeFilter: ImageFilter
  adjustments: CanvasAdjustments
  canvas: FabricCanvasHandle | null
  draft: ProjectDraft
  draggedLayerId: string | null
  filterIntensity: number
  layers: CanvasLayer[]
  onAdjustmentsChange: (adjustments: CanvasAdjustments) => void
  onClose: () => void
  onDragStart: (id: string) => void
  onDropLayer: (event: DragEvent<HTMLElement>, index: number) => void
  onFilterChange: (filter: ImageFilter) => void
  onFilterIntensityChange: (intensity: number) => void
  onFillChange: (color: string) => void
  onFormatChange: (id: string) => void
  onObjectStyleChange: (style: Parameters<FabricCanvasHandle['setActiveObjectStyle']>[0]) => void
  onTextPreset: (preset: TextPreset) => void
  onTextStyleChange: (style: Parameters<FabricCanvasHandle['setActiveTextStyle']>[0]) => void
  panel: Exclude<EditorPanel, null>
  selectedLayer: SelectedLayer | null
}

const panelDetails = {
  layers: { icon: StackSimple, title: 'Calques' },
  image: { icon: ImageSquare, title: 'Image' },
  text: { icon: TextT, title: 'Texte' },
  settings: { icon: Faders, title: 'Réglages' },
  shapes: { icon: Shapes, title: 'Formes' },
  format: { icon: Crop, title: 'Format' },
  filter: { icon: SlidersHorizontal, title: 'Filtre global' },
}

export function EditorInspector(props: Props) {
  const { panel } = props
  const heading = panelDetails[panel]
  const HeadingIcon = heading.icon

  return (
    <aside className={`editor-inspector ${panel === 'layers' ? 'is-layers' : ''}`} aria-label="Réglages de l’éditeur">
      <div className="inspector-heading">
        <HeadingIcon size={20} />
        <h2>{heading.title}</h2>
        <button className="icon-button" onClick={props.onClose} aria-label="Fermer le panneau"><X size={16} /></button>
      </div>
      <InspectorContent {...props} />
    </aside>
  )
}

function InspectorContent(props: Props) {
  const { panel, selectedLayer } = props
  if (panel === 'layers') {
    return <LayerPanel canvas={props.canvas} draggedLayerId={props.draggedLayerId} layers={props.layers} onDragStart={props.onDragStart} onDrop={props.onDropLayer} selectedLayer={selectedLayer} />
  }
  if (panel === 'image') return selectedLayer?.kind === 'image' ? <ImageControls canvas={props.canvas} /> : <p className="inspector-hint">Sélectionnez une image pour régler son cadrage.</p>
  if (panel === 'text') return <TextPanel {...props} />
  if (panel === 'shapes') return <ShapesPanel {...props} />
  if (panel === 'settings') return <AdjustmentsPanel {...props} />
  if (panel === 'format') return <FormatPanel {...props} />
  return <FilterPanel {...props} />
}

function TextPanel({ onTextPreset, onTextStyleChange, selectedLayer }: Props) {
  return (
    <>
      <div className="text-preset-grid">
        {textPresets.map((preset) => (
          <button key={preset.id} type="button" onClick={() => onTextPreset(preset.id)}>
            <span className={`text-preset-sample is-${preset.id}`}>{preset.sample}</span>
            <strong>{preset.label}</strong>
          </button>
        ))}
      </div>
      {selectedLayer?.kind === 'text'
        ? <TextControls selection={selectedLayer} onChange={onTextStyleChange} />
        : <p className="inspector-hint">Choisissez un style pour ajouter un texte centré, ou sélectionnez un texte existant.</p>}
    </>
  )
}

function ShapesPanel({ canvas, onFillChange, onObjectStyleChange, selectedLayer }: Props) {
  return (
    <>
      <div className="shape-actions">
        <span>Ajouter une forme</span>
        <div>{shapes.map((shape) => <button key={shape.kind} onClick={() => canvas?.addShape(shape.kind)}>{shape.label}</button>)}</div>
      </div>
      {selectedLayer?.kind === 'shape' && (
        <div className="inspector-fields">
          <label className="color-field"><span>Couleur</span><input type="color" value={selectedLayer.fill ?? '#e76b4d'} onChange={(event) => onFillChange(event.target.value)} /></label>
          <div className="field-pair">
            <label><span>Rotation</span><input type="number" min="-360" max="360" value={Math.round(selectedLayer.angle ?? 0)} onChange={(event) => onObjectStyleChange({ angle: Number(event.target.value) || 0 })} /></label>
            <label><span>Opacité %</span><input type="number" min="0" max="100" value={Math.round((selectedLayer.opacity ?? 1) * 100)} onChange={(event) => onObjectStyleChange({ opacity: Math.max(0, Math.min(1, Number(event.target.value) / 100)) })} /></label>
          </div>
        </div>
      )}
    </>
  )
}

function AdjustmentsPanel({ adjustments, onAdjustmentsChange }: Props) {
  return (
    <div className="adjustment-panel">
      <p className="inspector-hint">Ces réglages s’appliquent à toute la composition et sont conservés dans le projet.</p>
      {adjustmentControls.map((control) => (
        <label key={control.key} className="adjustment-control">
          <span><strong>{control.label}</strong><output>{adjustments[control.key]}{control.unit}</output></span>
          <input type="range" min={control.min} max={control.max} step="1" value={adjustments[control.key]} onChange={(event) => onAdjustmentsChange({ ...adjustments, [control.key]: Number(event.target.value) })} />
        </label>
      ))}
      <button type="button" className="reset-adjustments" onClick={() => onAdjustmentsChange({ brightness: 0, contrast: 0, hue: 0, saturation: 0, threshold: 0 })}>Réinitialiser les réglages</button>
    </div>
  )
}

function FormatPanel({ draft, onFormatChange }: Props) {
  return (
    <div className="format-list">
      <p className="inspector-hint">Le format change le cadre du projet sans étirer les calques.</p>
      {projectFormats.map((format) => (
        <button className={draft.format.id === format.id ? 'is-active' : ''} key={format.id} onClick={() => onFormatChange(format.id)}>
          <span className={`format-shape ${format.id}`} />
          <span><strong>{format.label}</strong><small>{format.width} × {format.height} px</small></span>
        </button>
      ))}
    </div>
  )
}

function FilterPanel({ activeFilter, draft, filterIntensity, onFilterChange, onFilterIntensityChange }: Props) {
  const preview = draft.renderedImageUrl ?? draft.image?.url
  return (
    <div className="filter-panel">
      <p className="inspector-hint">Le filtre couvre toujours toute la composition et reste enregistré comme calque global.</p>
      <div className="filter-card-grid">
        {filterOptions.map((filter) => (
          <button key={filter.id} type="button" className={activeFilter === filter.id ? 'is-active' : ''} onClick={() => onFilterChange(filter.id)}>
            <span className="filter-preview">
              {preview ? <img src={preview} alt="" style={{ filter: filterPreviewCss(filter.id) }} /> : <span className="filter-preview-placeholder" style={{ filter: filterPreviewCss(filter.id) }} />}
            </span>
            <strong>{filter.label}</strong>
          </button>
        ))}
      </div>
      <label className="filter-intensity">
        <span><strong>Intensité</strong><output>{filterIntensity}%</output></span>
        <input type="range" min="0" max="100" step="1" value={filterIntensity} disabled={activeFilter === 'none'} onChange={(event) => onFilterIntensityChange(Number(event.target.value))} />
      </label>
    </div>
  )
}
