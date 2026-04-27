'use client'
import { useEffect, useRef } from 'react'

// Great circle approximation for drawing route
function interpolateGreatCircle(start, end, steps = 80) {
  const toRad = d => (d * Math.PI) / 180
  const toDeg = r => (r * 180) / Math.PI
  const lat1 = toRad(start.lat), lon1 = toRad(start.lng)
  const lat2 = toRad(end.lat),   lon2 = toRad(end.lng)
  const points = []
  for (let i = 0; i <= steps; i++) {
    const f = i / steps
    const A = Math.sin((1 - f) * Math.PI) / Math.sin(Math.PI)
    const B = Math.sin(f * Math.PI) / Math.sin(Math.PI)
    const x = A * Math.cos(lat1) * Math.cos(lon1) + B * Math.cos(lat2) * Math.cos(lon2)
    const y = A * Math.cos(lat1) * Math.sin(lon1) + B * Math.cos(lat2) * Math.sin(lon2)
    const z = A * Math.sin(lat1) + B * Math.sin(lat2)
    points.push([toDeg(Math.atan2(z, Math.sqrt(x*x + y*y))), toDeg(Math.atan2(y, x))])
  }
  return points
}

export default function TrackingMap({ origin, destination, currentPosition }) {
  const mapRef = useRef(null)
  const mapInstance = useRef(null)
  const posMarker = useRef(null)

  useEffect(() => {
    if (mapInstance.current) return

    // Import leaflet dynamically (client-only)
    import('leaflet').then(L => {
      // Fix default icon paths
      delete L.Icon.Default.prototype._getIconUrl
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
        iconUrl:       'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
        shadowUrl:     'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      })

      const map = L.map(mapRef.current, {
        center: [15, 40],
        zoom: 3,
        zoomControl: true,
        scrollWheelZoom: false,
        attributionControl: false,
      })
      mapInstance.current = map

      L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        subdomains: 'abcd', maxZoom: 19,
      }).addTo(map)

      // Origin marker
      const originIcon = L.divIcon({
        html: `<div style="width:12px;height:12px;background:#1A2E6F;border:2px solid #fff;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.3)"></div>`,
        className: '', iconAnchor: [6, 6],
      })
      L.marker([origin.lat, origin.lng], { icon: originIcon })
        .bindTooltip(origin.label, { permanent: false })
        .addTo(map)

      // Destination marker
      const destIcon = L.divIcon({
        html: `<div style="width:12px;height:12px;background:#1A2E6F;border:2px solid #fff;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.3)"></div>`,
        className: '', iconAnchor: [6, 6],
      })
      L.marker([destination.lat, destination.lng], { icon: destIcon })
        .bindTooltip(destination.label, { permanent: false })
        .addTo(map)

      // Great-circle route (dashed)
      const routePoints = interpolateGreatCircle(origin, destination)
      L.polyline(routePoints, {
        color: '#1A2E6F', weight: 2, opacity: 0.5,
        dashArray: '6 6',
      }).addTo(map)

      // Live position marker
      if (currentPosition) {
        const liveIcon = L.divIcon({
          html: `<div style="width:16px;height:16px;background:#F5C518;border:3px solid #1A2E6F;border-radius:50%;box-shadow:0 2px 8px rgba(0,0,0,0.4)"></div>`,
          className: '', iconAnchor: [8, 8],
        })
        posMarker.current = L.marker([currentPosition.lat, currentPosition.lng], { icon: liveIcon })
          .bindTooltip('Live Position', { permanent: false })
          .addTo(map)
      }

      // Fit map to bounds
      const allPoints = [
        [origin.lat, origin.lng],
        [destination.lat, destination.lng],
        ...(currentPosition ? [[currentPosition.lat, currentPosition.lng]] : []),
      ]
      map.fitBounds(allPoints, { padding: [40, 40] })
    })

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove()
        mapInstance.current = null
      }
    }
  }, [])

  // Update live marker when position changes
  useEffect(() => {
    if (!posMarker.current || !currentPosition) return
    posMarker.current.setLatLng([currentPosition.lat, currentPosition.lng])
  }, [currentPosition])

  return (
    <>
      <link
        rel="stylesheet"
        href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css"
      />
      <div ref={mapRef} style={{ height: 260, width: '100%' }} />
    </>
  )
}
