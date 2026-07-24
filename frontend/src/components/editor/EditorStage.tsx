import { ArrowsIn, Hand, Minus, Plus } from '@phosphor-icons/react'
import type { PointerEventHandler, RefObject, WheelEventHandler } from 'react'
import { FabricCanvas, type CanvasAdjustments, type CanvasLayer, type FabricCanvasHandle, type ImageFilter, type SelectedLayer } from '../FabricCanvas'
import type { ProjectDraft } from '../../lib/projects'

type Props = {
  canvasDisplayWidth: number
  canvasRef: RefObject<FabricCanvasHandle | null>
  canvasWrapRef: RefObject<HTMLDivElement | null>
  draft: ProjectDraft
  isPanMode: boolean
  isPanning: boolean
  onAdjustmentsChange: (adjustments: CanvasAdjustments) => void
  onCanvasChange: (content: Record<string, unknown>, background: string | undefined) => void
  onGlobalFilterChange: (filter: ImageFilter, intensity: number) => void
  onLayersChange: (layers: CanvasLayer[]) => void
  onPanModeChange: (value: boolean) => void
  onPointerDown: PointerEventHandler<HTMLDivElement>
  onPointerMove: PointerEventHandler<HTMLDivElement>
  onPointerStop: PointerEventHandler<HTMLDivElement>
  onSelectionChange: (selection: SelectedLayer | null) => void
  onWheel: WheelEventHandler<HTMLDivElement>
  onZoomChange: (zoom: number) => void
  project: ProjectDraft
  viewportRef: RefObject<HTMLDivElement | null>
  zoom: number
}

export function EditorStage(props: Props) {
  return (
    <section className="editor-stage" aria-label="Zone de composition">
      <div
        ref={props.viewportRef}
        className={`canvas-viewport ${props.isPanMode ? 'is-pan-mode' : ''} ${props.isPanning ? 'is-panning' : ''}`}
        onPointerDown={props.onPointerDown}
        onPointerMove={props.onPointerMove}
        onPointerUp={props.onPointerStop}
        onPointerCancel={props.onPointerStop}
        onWheel={props.onWheel}
      >
        <div className="canvas-space">
          <div ref={props.canvasWrapRef} className="canvas-wrap" style={{ aspectRatio: `${props.draft.format.width} / ${props.draft.format.height}`, width: `${props.canvasDisplayWidth}px` }}>
            <FabricCanvas
              ref={props.canvasRef}
              project={props.project}
              onAdjustmentsChange={props.onAdjustmentsChange}
              onChange={props.onCanvasChange}
              onGlobalFilterChange={props.onGlobalFilterChange}
              onLayersChange={props.onLayersChange}
              onSelectionChange={props.onSelectionChange}
            />
          </div>
        </div>
      </div>
      <div className="zoom-control" aria-label="Zoom et déplacement du canevas">
        <button type="button" onClick={() => props.onZoomChange(props.zoom - 10)} aria-label="Dézoomer"><Minus size={15} /></button>
        <label title="Ctrl ou Cmd + molette pour zoomer sous le curseur">
          <span>{props.zoom}%</span>
          <input type="range" min="25" max="200" step="5" value={props.zoom} onChange={(event) => props.onZoomChange(Number(event.target.value))} aria-label="Niveau de zoom" />
        </label>
        <button type="button" onClick={() => props.onZoomChange(props.zoom + 10)} aria-label="Zoomer"><Plus size={15} /></button>
        <button type="button" onClick={() => props.onZoomChange(100)} aria-label="Ajuster à l’écran" title="Ajuster à l’écran"><ArrowsIn size={15} /></button>
        <button type="button" className={props.isPanMode ? 'is-active' : ''} onClick={() => props.onPanModeChange(!props.isPanMode)} aria-label="Déplacer la zone de travail" title="Déplacer la zone de travail"><Hand size={15} /></button>
      </div>
    </section>
  )
}
