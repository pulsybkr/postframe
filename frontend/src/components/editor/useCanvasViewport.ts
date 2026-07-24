import { useCallback, useEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react'

export function useCanvasViewport() {
  const viewportRef = useRef<HTMLDivElement>(null)
  const canvasWrapRef = useRef<HTMLDivElement>(null)
  const panStartRef = useRef<{ left: number; top: number; x: number; y: number } | null>(null)
  const [zoom, setZoom] = useState(100)
  const [isPanMode, setIsPanMode] = useState(false)
  const [isPanning, setIsPanning] = useState(false)
  const [viewportSize, setViewportSize] = useState({ height: 640, width: 900 })

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const updateSize = () => setViewportSize({ height: viewport.clientHeight, width: viewport.clientWidth })
    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [])

  function startPan(event: PointerEvent<HTMLDivElement>) {
    if (!isPanMode && event.button !== 1) return
    const viewport = viewportRef.current
    if (!viewport) return
    event.preventDefault()
    viewport.setPointerCapture(event.pointerId)
    panStartRef.current = { left: viewport.scrollLeft, top: viewport.scrollTop, x: event.clientX, y: event.clientY }
    setIsPanning(true)
  }

  function movePan(event: PointerEvent<HTMLDivElement>) {
    const viewport = viewportRef.current
    const start = panStartRef.current
    if (!viewport || !start) return
    viewport.scrollLeft = start.left - (event.clientX - start.x)
    viewport.scrollTop = start.top - (event.clientY - start.y)
  }

  function stopPan() {
    panStartRef.current = null
    setIsPanning(false)
  }

  function changeZoom(requestedZoom: number, point?: { x: number; y: number }) {
    const viewport = viewportRef.current
    const canvas = canvasWrapRef.current
    const nextZoom = Math.max(25, Math.min(200, Math.round(requestedZoom / 5) * 5))
    if (!viewport || !canvas || nextZoom === zoom) {
      setZoom(nextZoom)
      return
    }

    const viewportRect = viewport.getBoundingClientRect()
    const before = canvas.getBoundingClientRect()
    const focusX = point?.x ?? viewportRect.left + viewportRect.width / 2
    const focusY = point?.y ?? viewportRect.top + viewportRect.height / 2
    const relativeX = Math.max(0, Math.min(1, (focusX - before.left) / before.width))
    const relativeY = Math.max(0, Math.min(1, (focusY - before.top) / before.height))

    setZoom(nextZoom)
    requestAnimationFrame(() => {
      const after = canvas.getBoundingClientRect()
      viewport.scrollLeft += after.left + after.width * relativeX - focusX
      viewport.scrollTop += after.top + after.height * relativeY - focusY
    })
  }

  function zoomWithWheel(event: WheelEvent<HTMLDivElement>) {
    if (!event.ctrlKey && !event.metaKey) return
    event.preventDefault()
    changeZoom(zoom + (event.deltaY < 0 ? 10 : -10), { x: event.clientX, y: event.clientY })
  }

  const resetViewport = useCallback(() => {
    setZoom(100)
    setIsPanMode(false)
    setIsPanning(false)
  }, [])

  return {
    canvasWrapRef,
    changeZoom,
    isPanMode,
    isPanning,
    movePan,
    resetViewport,
    setIsPanMode,
    startPan,
    stopPan,
    viewportRef,
    viewportSize,
    zoom,
    zoomWithWheel,
  }
}
