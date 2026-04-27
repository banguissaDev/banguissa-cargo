'use client'
export const dynamic = 'force-dynamic'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Package, AlertTriangle, CheckCircle, MapPin,
  Plane, Anchor, Truck, RefreshCw, MoreVertical
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import StatusBadge from '@/components/shipments/StatusBadge'
import styles from './shipments.module.css'

const STATUS_TABS = [
  { key: 'active',    label: 'Active',    statuses: ['in_transit','in_warehouse','ordered','loading','at_sea','customs'] },
  { key: 'delayed',   label: 'Delayed',   statuses: ['delayed'] },
  { key: 'completed', label: 'Completed', statuses: ['delivered'] },
]

const MODE_ICON = {
  sea_freight:     <Anchor size={14} />,
  air_cargo:       <Plane size={14} />,
  inland_transport:<Truck size={14} />,
  rail:            <Truck size={14} />,
}

const MODE_LABEL = {
  sea_freight: 'Sea Freight', air_cargo: 'Air Cargo',
  inland_transport: 'Inland Transport', rail: 'Rail',
}

export default function ActiveShipmentsPage() {
  const supabase = createClient()
  const router = useRouter()
  const [tab, setTab] = useState('active')
  const [shipments, setShipments] = useState([])
  const [loading, setLoading] = useState(true)
  const [counts, setCounts] = useState({ active: 0, delayed: 0, completed: 0 })

  useEffect(() => {
    fetchShipments()
    // Realtime subscription
    const channel = supabase
      .channel('shipments-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shipments' }, fetchShipments)
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [])

  async function fetchShipments() {
    const { data } = await supabase
      .from('shipments')
      .select('*')
      .order('created_at', { ascending: false })

    if (data) {
      setShipments(data)
      setCounts({
        active:    data.filter(s => STATUS_TABS[0].statuses.includes(s.status)).length,
        delayed:   data.filter(s => s.status === 'delayed').length,
        completed: data.filter(s => s.status === 'delivered').length,
      })
    }
    setLoading(false)
  }

  const filtered = shipments.filter(s =>
    STATUS_TABS.find(t => t.key === tab)?.statuses.includes(s.status)
  )

  const featured = filtered[0]
  const others   = filtered.slice(1)

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className="page-header">
        <div className="page-header-top">
          <div>
            <h1 className="page-title">My Shipments</h1>
            <p className="page-subtitle">
              Managing {counts.active} active global logistics flows
            </p>
          </div>
          <div className="tabs">
            {STATUS_TABS.map(t => (
              <button
                key={t.key}
                className={`tab-btn${tab === t.key ? ' active' : ''}`}
                onClick={() => setTab(t.key)}
              >
                {t.label} ({counts[t.key]})
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className={styles.skeletonGrid}>
          {[...Array(3)].map((_, i) => (
            <div key={i} className={`card ${styles.skeletonCard}`}>
              <div className="skeleton" style={{ height: 20, width: '60%', marginBottom: 12 }} />
              <div className="skeleton" style={{ height: 14, width: '40%', marginBottom: 24 }} />
              <div className="skeleton" style={{ height: 6, width: '100%' }} />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state card card-padded">
          <Package size={48} strokeWidth={1} />
          <p>No {tab} shipments found.</p>
        </div>
      ) : (
        <div className={styles.layout}>
          {/* Left column */}
          <div className={styles.leftCol}>
            {/* Featured shipment card */}
            {featured && (
              <div
                className={`card card-padded card-hover ${styles.featuredCard}`}
                onClick={() => router.push(`/shipments/${featured.id}/tracking`)}
              >
                <div className={styles.featuredTop}>
                  <span className={styles.trackingId}>
                    SHIPMENT ID: #{featured.tracking_id}
                  </span>
                  <StatusBadge status={featured.status} />
                </div>

                <h2 className={styles.featuredRoute}>
                  {featured.origin_city}
                  <span className={styles.routeArrow}>→</span>
                  {featured.destination_city}
                </h2>

                {/* Progress track */}
                <div className={styles.progressTrack}>
                  <div className={styles.progressOrigin}>
                    <Anchor size={20} color="var(--color-primary)" />
                    <span>{featured.origin_port}</span>
                    <span className={styles.progressDate}>
                      {featured.created_at ? new Date(featured.created_at).toLocaleDateString('en-GB', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' }) : '—'}
                    </span>
                  </div>
                  <div className={styles.progressBarWrap}>
                    <div className="progress-bar-track" style={{ flex: 1 }}>
                      <div
                        className="progress-bar-fill"
                        style={{ width: `${featured.progress_pct}%` }}
                      />
                    </div>
                    <div className={styles.progressShip} style={{ left: `${featured.progress_pct}%` }}>
                      <Package size={16} />
                    </div>
                  </div>
                  <div className={styles.progressDest}>
                    <Anchor size={20} color="var(--color-text-muted)" />
                    <span>{featured.destination_port}</span>
                    <span className={styles.progressDate}>
                      Est. {featured.estimated_arrival ? new Date(featured.estimated_arrival).toLocaleDateString('en-GB',{month:'short',day:'numeric'}) : '—'}
                    </span>
                  </div>
                </div>

                <div className={styles.featuredFooter}>
                  <div>
                    <span className={styles.etaLabel}>Estimated Arrival</span>
                    <span className={`${styles.etaValue} ${featured.status === 'delayed' ? styles.etaDelayed : ''}`}>
                      {featured.status === 'delayed' ? '⚠ Delayed: ' : ''}
                      {featured.estimated_arrival
                        ? new Date(featured.estimated_arrival).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})
                        : '—'}
                    </span>
                  </div>
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={(e) => { e.stopPropagation(); }}
                  >
                    Contact Agent
                  </button>
                </div>
              </div>
            )}

            {/* Other shipments table */}
            {others.length > 0 && (
              <div className="card" style={{ marginTop: 20 }}>
                <div className={styles.tableHeader}>
                  <h3 className={styles.tableTitle}>Other Active Shipments</h3>
                  <button className="btn btn-ghost btn-sm">View All</button>
                </div>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ID & Description</th>
                      <th>Route</th>
                      <th>Mode</th>
                      <th>ETA</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {others.map(s => (
                      <tr
                        key={s.id}
                        onClick={() => router.push(`/shipments/${s.id}/tracking`)}
                        style={{ cursor: 'pointer' }}
                      >
                        <td>
                          <div className="table-id">#{s.tracking_id}</div>
                          <div className="table-sub">{s.cargo_type}</div>
                        </td>
                        <td>
                          <div className="route-display">
                            <span>{s.origin_city}</span>
                            <span className="route-arrow">→</span>
                            <span>{s.destination_city}</span>
                          </div>
                        </td>
                        <td>
                          <div className={styles.modeCell}>
                            {MODE_ICON[s.transport_mode]}
                            <span>{MODE_LABEL[s.transport_mode]}</span>
                          </div>
                        </td>
                        <td className="text-sm text-secondary">
                          {s.estimated_arrival
                            ? new Date(s.estimated_arrival).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
                            : '—'}
                        </td>
                        <td><StatusBadge status={s.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Right column */}
          <div className={styles.rightCol}>
            {/* Mini featured card */}
            {featured && (
              <div className="card card-padded" style={{ marginBottom: 16 }}>
                <div className={styles.miniCardTop}>
                  <span className="table-id">#{filtered[0]?.tracking_id}</span>
                  <StatusBadge status={featured.status === 'in_transit' ? 'in_transit' : featured.status} />
                </div>
                <div className="route-display" style={{ margin: '8px 0', fontSize: 13 }}>
                  <span>{featured.origin_city}</span>
                  <span className="route-arrow">→</span>
                  <span>{featured.destination_city}</span>
                </div>
                <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 12 }}>
                  {featured.cargo_type || `Container ${featured.container_type}`}
                </p>
                <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--color-text-secondary)' }}>
                  <span>Progress</span>
                  <span style={{ fontWeight: 600 }}>{featured.progress_pct}%</span>
                </div>
                <div className="progress-bar-track">
                  <div className="progress-bar-fill" style={{ width: `${featured.progress_pct}%` }} />
                </div>
                {featured.estimated_arrival && (
                  <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 8 }}>
                    Arrival in {Math.ceil((new Date(featured.estimated_arrival) - new Date()) / 86400000)} days
                  </p>
                )}
              </div>
            )}

            {/* Map preview */}
            <div className="card" style={{ overflow: 'hidden', borderRadius: 'var(--radius-lg)' }}>
              <div className={styles.mapPlaceholder}>
                <MapPin size={32} color="var(--color-accent)" />
              </div>
              <div style={{ padding: '12px 16px', borderTop: '1px solid var(--color-border)' }}>
                <p style={{ fontSize: 12, fontWeight: 600 }}>Last Update: #{featured?.tracking_id}</p>
                <p style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>Position: North Atlantic Ocean</p>
                <p style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>Next reporting expected in 2h 14m</p>
              </div>
            </div>

            {/* Logistics summary */}
            <div className={`card card-padded ${styles.summaryCard}`}>
              <p className="text-xs text-upper text-muted" style={{ marginBottom: 12 }}>Logistics Summary</p>
              <div className={styles.summaryValue}>1,429</div>
              <div className={styles.summaryMeta}>
                <span>Tons Shipped (MTD)</span>
                <span className={styles.summaryUp}>+12% vs last month</span>
              </div>
              <div className={styles.summaryDivider} />
              <div className={styles.summaryPerf}>98.4%</div>
              <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>On-Time Performance</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
