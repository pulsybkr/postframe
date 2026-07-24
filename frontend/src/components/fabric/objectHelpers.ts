import { Canvas, Circle, Ellipse, FabricImage, IText, Line, Rect, Triangle, type FabricObject } from 'fabric'
import type { CanvasLayer, ImageFilter, LayerKind, SelectedLayer, ShapeKind, TextPreset } from './types'

const selectionControlStyle = {
  borderColor: '#d85a3c',
  borderScaleFactor: 2.5,
  cornerColor: '#fff7f2',
  cornerSize: 26,
  cornerStrokeColor: '#d85a3c',
  padding: 12,
  transparentCorners: false,
  touchCornerSize: 40,
}

export function objectMeta(object: FabricObject) {
  return object as FabricObject & {
    postframeFilter?: ImageFilter
    postframeFilterIntensity?: number
    postframeId?: string
    postframeKind?: LayerKind
    postframeName?: string
  }
}

export function nameObject(object: FabricObject, kind: LayerKind, name: string) {
  const meta = objectMeta(object)
  meta.postframeId ??= crypto.randomUUID()
  meta.postframeKind = kind
  meta.postframeName = name
  if (kind !== 'filter') object.set(selectionControlStyle)
}

export function ensureObjectMetadata(canvas: Canvas) {
  canvas.getObjects().forEach((object) => {
    const inferredFilter = object instanceof Rect && object.evented === false && object.selectable === false && Boolean(object.globalCompositeOperation)
    const kind: LayerKind = objectMeta(object).postframeKind ?? (inferredFilter ? 'filter' : object instanceof FabricImage ? 'image' : object instanceof IText ? 'text' : 'shape')
    nameObject(object, kind, kind === 'image' ? 'Image' : kind === 'text' ? 'Texte' : kind === 'filter' ? 'Filtre global' : 'Forme')
  })
}

export function toLayer(object: FabricObject): CanvasLayer {
  const meta = objectMeta(object)
  const kind: LayerKind = meta.postframeKind ?? (object instanceof FabricImage ? 'image' : object instanceof IText ? 'text' : 'shape')
  const fallback = kind === 'image' ? 'Image' : kind === 'text' ? 'Texte' : kind === 'filter' ? 'Filtre' : 'Forme'
  const readableName = object instanceof IText && object.text?.trim()
    ? object.text.trim().replace(/\s+/g, ' ').slice(0, 28)
    : meta.postframeName ?? fallback
  return { id: meta.postframeId ?? crypto.randomUUID(), kind, name: readableName }
}

export function toSelectedLayer(object: FabricObject): SelectedLayer {
  return {
    ...toLayer(object),
    fill: typeof object.fill === 'string' ? object.fill : undefined,
    fontFamily: object instanceof IText ? object.fontFamily : undefined,
    fontSize: object instanceof IText && typeof object.fontSize === 'number' ? object.fontSize : undefined,
    fontWeight: object instanceof IText ? String(object.fontWeight ?? 'normal') : undefined,
    fontStyle: object instanceof IText ? object.fontStyle : undefined,
    underline: object instanceof IText ? object.underline : undefined,
    textAlign: object instanceof IText ? object.textAlign : undefined,
    lineHeight: object instanceof IText ? object.lineHeight : undefined,
    charSpacing: object instanceof IText ? object.charSpacing : undefined,
    opacity: object.opacity,
    angle: object.angle,
    stroke: typeof object.stroke === 'string' ? object.stroke : undefined,
    strokeWidth: object.strokeWidth,
  }
}

export function fitImageToCanvas(canvas: Canvas, image: FabricImage, margin = 1, mode: 'cover' | 'contain' = 'cover') {
  const element = image.getElement()
  const sourceWidth = image.width || ('naturalWidth' in element ? element.naturalWidth : element.width)
  const sourceHeight = image.height || ('naturalHeight' in element ? element.naturalHeight : element.height)
  const scaleX = (canvas.width! * margin) / sourceWidth
  const scaleY = (canvas.height! * margin) / sourceHeight
  const scale = mode === 'cover' ? Math.max(scaleX, scaleY) : Math.min(scaleX, scaleY)
  image.set({ left: canvas.width! / 2, originX: 'center', originY: 'center', scaleX: scale, scaleY: scale, top: canvas.height! / 2 })
  image.setCoords()
}

export function createPresetText(canvas: Canvas, preset: TextPreset) {
  const { text, ...style } = textPresetDefinition(canvas, preset)
  return new IText(text, { ...style, left: canvas.width! / 2, originX: 'center', originY: 'center', textAlign: 'center', top: canvas.height! / 2 })
}

export function textPresetStyle(canvas: Canvas, preset: TextPreset) {
  const { text: _text, ...style } = textPresetDefinition(canvas, preset)
  return { ...style, fontStyle: style.fontStyle ?? 'normal', paintFirst: style.paintFirst ?? 'fill', stroke: style.stroke, strokeWidth: style.strokeWidth ?? 0 }
}

function textPresetDefinition(canvas: Canvas, preset: TextPreset) {
  const baseSize = Math.max(32, Math.round(canvas.width! / 18))
  return {
    body: { fill: '#1f1d1b', fontFamily: 'Arial', fontSize: baseSize, fontWeight: 'normal', text: 'Double-cliquez pour écrire' },
    title: { fill: '#1f1d1b', fontFamily: 'Arial', fontSize: Math.round(baseSize * 1.8), fontWeight: 'bold', text: 'Votre grand titre' },
    subtitle: { fill: '#e76b4d', fontFamily: 'Georgia', fontSize: Math.round(baseSize * 1.15), fontStyle: 'italic' as const, fontWeight: 'normal', text: 'Une ligne qui donne le ton' },
    outline: { fill: '#ffffff', fontFamily: 'Impact', fontSize: Math.round(baseSize * 1.65), fontWeight: 'normal', paintFirst: 'stroke' as const, stroke: '#1f1d1b', strokeWidth: Math.max(2, Math.round(baseSize * 0.08)), text: 'TEXTE CONTOUR' },
  }[preset]
}

export function createShape(shape: ShapeKind, options: { fill: string; height: number; left: number; top: number; width: number }) {
  if (shape === 'circle') return new Circle({ ...options, radius: options.width / 2 })
  if (shape === 'triangle') return new Triangle(options)
  if (shape === 'ellipse') return new Ellipse({ ...options, rx: options.width / 2, ry: options.height / 3 })
  if (shape === 'diamond') return new Rect({ ...options, angle: 45, height: options.height * 0.72, width: options.width * 0.72 })
  if (shape === 'line') return new Line([options.left, options.top, options.left + options.width, options.top], { fill: options.fill, stroke: options.fill, strokeWidth: Math.max(8, options.width / 18) })
  return new Rect({ ...options, rx: 18, ry: 18 })
}

export function shapeLabel(shape: ShapeKind) {
  return { rectangle: 'Rectangle', circle: 'Cercle', triangle: 'Triangle', ellipse: 'Ellipse', diamond: 'Losange', line: 'Ligne' }[shape]
}

export function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('image-unreadable'))
    reader.readAsDataURL(file)
  })
}
