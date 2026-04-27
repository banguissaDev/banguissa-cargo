'use client'
import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
  Share2, Download, CheckCircle2, Circle,
  Anchor, Package, FileCheck, Truck,
  Clock, Activity, PhoneCall, AlertOctagon
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import StatusBadge from '@/components/shipments/StatusBadge'
import styles from './tracking.module.css'

// Dynamically import Leaflet (SSR disabled — Leaflet requires window)
const TrackingMap = dynamic(() => import('@/components/tracking/TrackingMap'), { ssr: false, loading: () => <div className={styles.mapLoading}>Loading map…</div> })

const TIMELINE_STEPS = [
  { key: 'ordered',      label: 'Ordered',     icon: Package },
  { key: 'in_warehouse', label: 'In Warehouse', icon: Package },
  { key: 'in_transit',   label: 'In Transit',  icon: Truck },
  { key: 'customs',      label: 'Customs',     icon: FileCheck },
  { key: 'delivered',    label: 'Delivered',   icon: CheckCircle2 },
]

const STATUS_STEP_MAP = {
  ordered: 0, in_warehouse: 1, loading: 1,
  at_sea: 2, in_transit: 2, delayed: 2,
  customs: 3, delivered: 4,
}

export default function TrackingPage() {
  const { id } = useParams()
  const supabase = createClient()

  const [shipment, setShipment] = useState(null)
  const [events, setEvents] = useState([])
  const [positions, setPositions] = useState([])
  const [livePos, setLivePos] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchAll = useCallback(async () => {
    const [{ data: s }, { data: ev }, { data: pos }] = await Promise.all([
      supabase.from('shipments').select('*').eq('id', id).single(),
      supabase.from('tracking_events').select('*').eq('shipment_id', id).order('occurred_at', { ascending: false }),
      supabase.from('tracking_positions').select('*').eq('shipment_id', id).order('recorded_at', { ascending: false }),
    ])
    setShipment(s)
    setEvents(ev || [])
    const posData = pos || []
    setPositions(posData)
    if (posData.length > 0) setLivePos(posData[0])
    setLoading(false)
  }, [id, supabase])

  useEffect(() => {
    fetchAll()
    // Realtime: positions
    const posCh = supabase
      .channel(`pos-${id}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'tracking_positions',
        filter: `shipment_id=eq.${id}`,
      }, (payload) => {
        setLivePos(payload.new)
        setPositions(prev => [payload.new, ...prev])
      })
      .subscribe()
    // Realtime: events
    const evCh = supabase
      .channel(`ev-${id}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'tracking_events',
        filter: `shipment_id=eq.${id}`,
      }, (payload) => {
        setEvents(prev => [payload.new, ...prev])
      })
      .subscribe()

    return () => {
      supabase.removeChannel(posCh)
      supabase.removeChannel(evCh)
    }
  }, [fetchAll, id, supabase])

  if (loading) return (
    <div className={styles.loadingWrap}>
      {[...Array(4)].map((_, i) => (
        <div key={i} className="skeleton" style={{ height: 80, borderRadius: 12, marginBottom: 16 }} />
      ))}
    </div>
  )

  if (!shipment) return (
    <div className="empty-state card card-padded">
      <Package size={48} strokeWidth={1} />
      <p>Shipment not found.</p>
    </div>
  )

  const currentStep = STATUS_STEP_MAP[shipment.status] ?? 2

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.pageHeader}>
        <div>
          <p className={styles.shipmentIdLabel}>SHIPMENT ID: {shipment.tracking_id}</p>
          <h1 className="page-title">Track Your Cargo</h1>
        </div>
        <div className={styles.headerActions}>
          <button className="btn btn-outline btn-sm">
            <Share2 size={14} /> Share Tracking
          </button>
          <button className="btn btn-outline btn-sm">
            <Download size={14} /> Invoice
          </button>
        </div>
      </div>

      {/* Main grid */}
      <div className={styles.mainGrid}>
        {/* Left column */}
        <div className={styles.leftCol}>
          {/* Tracking status card */}
          <div className="card card-padded" style={{ marginBottom: 20 }}>
            <h2 className={styles.sectionTitle}>Tracking Status</h2>

            {/* Timeline */}
            <div className={styles.timeline}>
              {TIMELINE_STEPS.map((step, idx) => {
                const done    = idx < currentStep
                const current = idx === currentStep
                const Icon    = step.icon
                return (
                  <div key={step.key} className={styles.timelineStep}>
                    <div className={`${styles.timelineIcon} ${done ? styles.done : ''} ${current ? styles.current : ''}`}>
                      {done ? <CheckCircle2 size={18} /> : <Icon size={18} />}
                    </div>
                    <span className={`${styles.timelineLabel} ${current ? styles.currentLabel : ''}`}>
                      {step.label}
                    </span>
                    {current && <span className={styles.activeNow}>Active Now</span>}
                    {!done && !current && step.key === 'customs' && (
                      <span className={styles.pendingLabel}>Pending</span>
                    )}
                    {idx < TIMELINE_STEPS.length - 1 && (
                      <div className={`${styles.timelineConnector} ${done ? styles.connectorDone : ''}`} />
                    )}
                  </div>
                )
              })}
            </div>

            <hr className="divider" />

            {/* Info row */}
            <div className={styles.infoRow}>
              <div className={styles.infoCell}>
                <Anchor size={18} color="var(--color-primary)" />
                <div>
                  <div className={styles.infoCellLabel}>Carrier</div>
                  <div className={styles.infoCellValue}>{shipment.carrier || '—'}</div>
                </div>
              </div>
              <div className={styles.infoCell}>
                <Package size={18} color="var(--color-primary)" />
                <div>
                  <div className={styles.infoCellLabel}>Gross Weight</div>
                  <div className={styles.infoCellValue}>{shipment.gross_weight_kg?.toLocaleString()} kg</div>
                </div>
              </div>
              <div className={styles.infoCell}>
                <Clock size={18} color="var(--color-primary)" />
                <div>
                  <div className={styles.infoCellLabel}>Estimated Arrival</div>
                  <div className={styles.infoCellValue}>
                    {shipment.estimated_arrival
                      ? new Date(shipment.estimated_arrival).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
                      : '—'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Activity log */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className={styles.cardHeader}>
              <h2 className={styles.sectionTitle}>Activity Log</h2>
              <button className="btn btn-ghost btn-sm">View All</button>
            </div>
            <div className={styles.activityList}>
              {events.length === 0 ? (
                <p style={{ padding: '16px 20px', color: 'var(--color-text-muted)', fontSize: 13 }}>No events yet.</p>
              ) : events.slice(0, 4).map((ev, i) => (
                <div key={ev.id} className={styles.activityItem}>
                  <div className={`${styles.activityDot} ${i === 0 ? styles.activityDotActive : ''}`} />
                  <div className={styles.activityContent}>
                    <p className={styles.activityTitle}>{ev.title}</p>
                    <p className={styles.activityDesc}>{ev.description}</p>
                    <p className={styles.activityTime}>
                      {new Date(ev.occurred_at).toLocaleString('en-GB',{
                        month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cargo contents */}
          <div className="card card-padded">
            <h2 className={styles.sectionTitle} style={{ marginBottom: 8 }}>Cargo Contents</h2>
            <p style={{ fontSize: 14, color: 'var(--color-text-secondary)' }}>{shipment.cargo_type || '—'}</p>
            {shipment.container_type && (
              <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 4 }}>
                Container: {shipment.container_type}
              </p>
            )}
          </div>
        </div>

        {/* Right column */}
        <div className={styles.rightCol}>
          {/* Map */}
          <div className="card" style={{ overflow: 'hidden', marginBottom: 20 }}>
            <div className={styles.mapHeader}>
              <span className={styles.liveIndicator}>
                <span className={styles.liveDot} /> Live Position
              </span>
              <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>
                {livePos?.location_name || 'Position unavailable'}
              </span>
            </div>
            <TrackingMap
              origin={{ lat: 31.2304, lng: 121.4737, label: shipment.origin_city }}
              destination={{ lat: 6.5244, lng: 3.3792, label: shipment.destination_city }}
              currentPosition={livePos ? { lat: Number(livePos.latitude), lng: Number(livePos.longitude) } : null}
            />
            <div className={styles.mapFooter}>
              <div>
                <span className={styles.mapFooterLabel}>Current Origin</span>
                <span className={styles.mapFooterValue}>{shipment.origin_city}</span>
              </div>
              <span style={{ color: 'var(--color-text-muted)', fontSize: 18 }}>→</span>
              <div style={{ textAlign: 'right' }}>
                <span className={styles.mapFooterLabel}>Destination</span>
                <span className={styles.mapFooterValue}>{shipment.destination_city}</span>
              </div>
            </div>
          </div>

          {/* Help panel */}
          <div className={`card card-padded ${styles.helpCard}`}>
            <div className={styles.helpIcon}>
              <PhoneCall size={24} />
            </div>
            <h3 className={styles.helpTitle}>Need Help?</h3>
            <p className={styles.helpDesc}>
              Our logistics experts are available 24/7 to assist with customs clearance or tracking inquiries.
            </p>
            <button className={`btn btn-accent btn-full ${styles.helpBtn}`}>
              Chat with Expert
            </button>
            <button className={`btn btn-outline btn-full ${styles.helpBtnSecondary}`}>
              Report Issue
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
