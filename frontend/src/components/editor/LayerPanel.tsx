import { CaretDown, CaretUp, ImageSquare, Shapes, SlidersHorizontal, TextT, Trash } from '@phosphor-icons/react'
import type { DragEvent } from 'react'
import type { CanvasLayer, FabricCanvasHandle, SelectedLayer } from '../FabricCanvas'

type Props = {
  canvas: FabricCanvasHandle | null
  draggedLayerId: string | null
  layers: CanvasLayer[]
  onDragStart: (id: string) => void
  onDrop: (event: DragEvent<HTMLElement>, index: number) => void
  selectedLayer: SelectedLayer | null
}

function LayerIcon({ kind }: { kind: CanvasLayer['kind'] }) {
  if (kind === 'text') return <TextT size={16} />
  if (kind === 'image') return <ImageSquare size={16} />
  if (kind === 'filter') return <SlidersHorizontal size={16} />
  return <Shapes size={16} />
}

export function LayerPanel({ canvas, draggedLayerId, layers, onDragStart, onDrop, selectedLayer }: Props) {
  return (
    <div className="layer-list" aria-label="Liste des calques" data-dragging={draggedLayerId ? 'true' : undefined}>
      {layers.length ? layers.map((layer, index) => (
        <div
          key={layer.id}
          draggable={layer.kind !== 'filter'}
          className={`layer-row ${selectedLayer?.id === layer.id ? 'is-selected' : ''}`}
          onDragStart={() => onDragStart(layer.id)}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => onDrop(event, index)}
        >
          {layer.kind !== 'filter' && (
            <button type="button" className="layer-delete" onClick={() => canvas?.removeLayer(layer.id)} aria-label={`Supprimer ${layer.name}`}><Trash size={14} /></button>
          )}
          <button className="layer-select" type="button" onClick={() => canvas?.selectLayer(layer.id)}>
            <LayerIcon kind={layer.kind} />
            <span><strong>{layer.name}</strong><small>{layer.kind === 'filter' ? 'Effet global' : 'Glissez pour réordonner'}</small></span>
          </button>
          {layer.kind !== 'filter' && (
            <span className="layer-row-actions">
              <button type="button" disabled={index === 0} onClick={() => canvas?.reorderLayer(layer.id, index - 1)} aria-label={`Monter ${layer.name}`}><CaretUp size={14} /></button>
              <button type="button" disabled={index === layers.length - 1} onClick={() => canvas?.reorderLayer(layer.id, index + 1)} aria-label={`Descendre ${layer.name}`}><CaretDown size={14} /></button>
            </span>
          )}
        </div>
      )) : <p className="inspector-hint">Ajoutez une image, un texte ou une forme.</p>}
    </div>
  )
}
