import React, { useRef, useEffect, memo } from 'react'
import land from './land.json'
const rad = Math.PI / 180
const dots = land.map(([lon, lat]) => [
  lon * rad,
  Math.cos(lat * rad),
  Math.sin(lat * rad),
])
export default memo(function Globe({ running }) {
  const ref = useRef(null),
    angle = useRef(-0.25)
  useEffect(() => {
    const c = ref.current.getContext('2d')
    let frame,
      prev = 0
    function draw(t) {
      if (running) frame = requestAnimationFrame(draw)
      if (prev && t - prev < 40) return
      if (prev) angle.current += Math.min(100, t - prev) * 0.00012
      prev = t
      c.clearRect(0, 0, 500, 500)
      c.fillStyle = '#91ffef'
      for (const [lon, r, y] of dots) {
        const x = Math.sin(lon + angle.current) * r,
          z = Math.cos(lon + angle.current) * r
        const h = y * 0.975 - z * 0.222
        const depth = z * 0.975 + y * 0.222
        if (depth < 0) continue
        c.globalAlpha = 0.32 + depth * 0.66
        c.beginPath()
        c.arc(250 + 246 * x, 250 - 246 * h, 1.1 + depth * 1.5, 0, Math.PI * 2)
        c.fill()
      }
    }
    draw(performance.now())
    return () => cancelAnimationFrame(frame)
  }, [running])
  return <canvas ref={ref} width="500" height="500" aria-hidden="true" />
})
