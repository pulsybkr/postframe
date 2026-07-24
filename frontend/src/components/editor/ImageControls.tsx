import { ArrowsIn, Crop, Minus, Plus } from '@phosphor-icons/react'
import type { FabricCanvasHandle } from '../FabricCanvas'

export function ImageControls({ canvas }: { canvas: FabricCanvasHandle | null }) {
  return (
    <div className="image-crop-actions">
      <p className="inspector-hint">Remplissez ou ajustez l’image, puis déplacez-la directement sur le canevas pour choisir le cadrage.</p>
      <div>
        <button onClick={() => canvas?.cropActiveImage()}><Crop size={15} /> Remplir</button>
        <button onClick={() => canvas?.containActiveImage()}><ArrowsIn size={15} /> Ajuster</button>
        <button onClick={() => canvas?.centerActiveImage()}>Centrer</button>
      </div>
      <div>
        <button onClick={() => canvas?.scaleActiveImage(0.9)}><Minus size={15} /> Image</button>
        <button onClick={() => canvas?.scaleActiveImage(1.1)}><Plus size={15} /> Image</button>
      </div>
    </div>
  )
}
