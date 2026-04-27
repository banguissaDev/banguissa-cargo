'use client'
export const dynamic = 'force-dynamic'
import { useState, useEffect } from 'react'
import {
  Package, Ship, CheckCircle2, AlertCircle,
  Calendar, Download, MoreVertical, Plus
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import { createClient } from '@/lib/supabase/client'
import StatusBadge from '@/components/shipments/StatusBadge'
import styles from './dashboard.module.css'

const CHART_DATA = [
  { month: 'JAN', china: 120, africa: 95  },
  { month: 'FEB', china: 145, africa: 110 },
  { month: 'MAR', china: 132, africa: 128 },
  { month: 'APR', china: 168, africa: 142 },
  { month: 'MAY', china: 155, africa: 160 },
  { month: 'JUN', china: 189, africa: 175 },
]

const NETWORK_ROUTES = [
  { route: 'Shanghai → Lagos',      pct: 98, color: '#F5C518' },
  { route: 'Ningbo → Durban',       pct: 82, color: '#F5C518' },
  { route: 'Guangzhou → Mombasa',   pct: 74, color: '#F5C518' },
]

export default function AdminDashboardPage() {
  const supabase = createClient()
  const [stats, setStats] = useState({ total: 0, transit: 0, delivered: 0, pending: 0 })
  const [shipments, setShipments] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateRange] = useState('Last 30 Days')

  useEffect(() => {
    fetchData()
    const ch = supabase
      .channel('admin-shipments')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shipments' }, fetchData)
      .subscribe()
    return () => supabase.removeChannel(ch)
  }, [])

  async function fetchData() {
    const { data } = await supabase
      .from('shipments')
      .select('*, clients(name)')
      .order('created_at', { ascending: false })

    if (data) {
      setShipments(data)
      setStats({
        total:     data.length,
        transit:   data.filter(s => ['in_transit','at_sea','loading','in_warehouse'].includes(s.status)).length,
        delivered: data.filter(s => s.status === 'delivered').length,
        pending:   data.filter(s => ['delayed','pending','customs'].includes(s.status)).length,
      })
    }
    setLoading(false)
  }

  const filtered = statusFilter === 'all'
    ? shipments
    : shipments.filter(s => s.status === statusFilter)

  const deliveredRate = stats.total > 0 ? Math.round((stats.delivered / stats.total) * 100) : 0

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className="page-header">
        <div className="page-header-top">
          <div>
            <h1 className="page-title">Operational Overview</h1>
            <p className="page-subtitle">Real-time logistics performance for China to Africa trade routes.</p>
          </div>
          <div className="page-actions">
            <button className="btn btn-outline btn-sm">
              <Calendar size={14} /> {dateRange}
            </button>
            <button className="btn btn-primary btn-sm">
              <Download size={14} /> Export Report
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className={styles.kpiGrid}>
        <KpiCard
          loading={loading}
          icon={<Package size={24} />}
          label="Total Shipments"
          value={stats.total.toLocaleString()}
          badge={{ text: '↑ 12%', color: 'green' }}
        />
        <KpiCard
          loading={loading}
          icon={<Ship size={24} />}
          label="In Transit"
          value={stats.transit.toLocaleString()}
          badge={{ text: 'Active now', color: 'blue' }}
        />
        <KpiCard
          loading={loading}
          icon={<CheckCircle2 size={24} />}
          label="Delivered"
          value={stats.delivered.toLocaleString()}
          badge={{ text: `${deliveredRate}% rate`, color: 'green' }}
          sub="Monthly goal"
        />
        <KpiCard
          loading={loading}
          icon={<AlertCircle size={24} />}
          label="Pending / Held"
          value={stats.pending.toLocaleString()}
          badge={{ text: 'High Priority', color: 'red' }}
        />
      </div>

      {/* Charts row */}
      <div className={styles.chartsRow}>
        {/* Volume chart */}
        <div className="card card-padded" style={{ flex: 1 }}>
          <div className={styles.chartHeader}>
            <div>
              <h2 className={styles.chartTitle}>Shipment Volume</h2>
              <p className="text-sm text-muted">Monthly cargo throughput across major hubs</p>
            </div>
            <div className={styles.chartLegend}>
              <span className={styles.legendDot} style={{ background: '#1A2E6F' }} />
              <span className="text-sm text-muted">China Hubs</span>
              <span className={styles.legendDot} style={{ background: '#F5C518' }} />
              <span className="text-sm text-muted">Africa Hubs</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={CHART_DATA} margin={{ top: 8, right: 16, bottom: 0, left: -10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#fff', border: '1px solid var(--color-border)', borderRadius: 8, fontSize: 12 }}
                cursor={{ stroke: 'var(--color-border)', strokeWidth: 1 }}
              />
              <Line type="monotone" dataKey="china" stroke="#1A2E6F" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
              <Line type="monotone" dataKey="africa" stroke="#F5C518" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Network Reach */}
        <div className={`card card-padded ${styles.networkCard}`}>
          <h2 className={styles.networkTitle}>Network Reach</h2>
          <p className="text-sm" style={{ color: 'rgba(255,255,255,0.6)', marginBottom: 24 }}>
            Active trade lane efficiency rating
          </p>
          {NETWORK_ROUTES.map(r => (
            <div key={r.route} className={styles.networkRoute}>
              <div className={styles.networkRouteTop}>
                <span className={styles.networkRouteLabel}>{r.route}</span>
                <span className={styles.networkRoutePct}>{r.pct}%</span>
              </div>
              <div className={styles.networkBar}>
                <div className={styles.networkBarFill} style={{ width: `${r.pct}%` }} />
              </div>
            </div>
          ))}
          <div className={styles.networkPartners}>
            <span className={styles.networkPartnersNum}>42</span>
            <span className={styles.networkPartnersLabel}>Global logistics partners integrated this quarter.</span>
          </div>
        </div>
      </div>

      {/* Recent Shipments */}
      <div className="card" style={{ marginTop: 20 }}>
        <div className={styles.tableHeader}>
          <h2 className={styles.tableTitle}>Recent Shipments</h2>
          <div className={styles.tableActions}>
            <select
              className={styles.filterSelect}
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              <option value="in_transit">In Transit</option>
              <option value="delivered">Delivered</option>
              <option value="pending">Pending</option>
              <option value="delayed">Delayed</option>
              <option value="customs">Customs</option>
            </select>
            <button className="btn btn-ghost btn-sm">View All</button>
          </div>
        </div>

        <table className="data-table">
          <thead>
            <tr>
              <th>Shipment ID</th>
              <th>Client</th>
              <th>Route</th>
              <th>Value (USD)</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              [...Array(4)].map((_, i) => (
                <tr key={i}>
                  {[...Array(6)].map((_, j) => (
                    <td key={j}><div className="skeleton" style={{ height: 14, borderRadius: 4 }} /></td>
                  ))}
                </tr>
              ))
            ) : filtered.slice(0, 8).map(s => (
              <tr key={s.id}>
                <td>
                  <div className="table-id">#{s.tracking_id}</div>
                  <div className="table-sub">{s.container_type}</div>
                </td>
                <td>
                  <div className={styles.clientCell}>
                    <div className="avatar" style={{ background: stringToColor(s.clients?.name || s.cargo_type || 'X') }}>
                      {(s.clients?.name || s.cargo_type || 'X').slice(0, 2).toUpperCase()}
                    </div>
                    <span>{s.clients?.name || '—'}</span>
                  </div>
                </td>
                <td>
                  <div className="route-display">
                    <span>{s.origin_city?.slice(0,3).toUpperCase()}</span>
                    <span className="route-arrow">→</span>
                    <span>{s.destination_city?.slice(0,3).toUpperCase()}</span>
                  </div>
                </td>
                <td style={{ fontWeight: 600 }}>
                  {s.value_usd ? `$${Number(s.value_usd).toLocaleString('en-US', { minimumFractionDigits: 2 })}` : '—'}
                </td>
                <td><StatusBadge status={s.status} /></td>
                <td>
                  <button className="btn btn-ghost btn-sm" style={{ padding: '4px 8px' }}>
                    <MoreVertical size={14} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className={styles.tableFoot}>
          <span className="text-sm text-muted">
            Showing {Math.min(8, filtered.length)} of {stats.total.toLocaleString()} total shipments
          </span>
          <div className={styles.pagination}>
            <button className="btn btn-ghost btn-sm" disabled>‹</button>
            <button className="btn btn-ghost btn-sm">›</button>
          </div>
        </div>
      </div>

      {/* FAB */}
      <button className={styles.fab} title="New Shipment">
        <Plus size={22} strokeWidth={2.5} />
      </button>
    </div>
  )
}

function KpiCard({ loading, icon, label, value, badge, sub }) {
  return (
    <div className={`card card-padded card-hover ${styles.kpiCard}`}>
      {loading ? (
        <>
          <div className="skeleton" style={{ height: 40, width: 40, borderRadius: '50%', marginBottom: 16 }} />
          <div className="skeleton" style={{ height: 32, width: '60%', marginBottom: 8 }} />
          <div className="skeleton" style={{ height: 14, width: '80%' }} />
        </>
      ) : (
        <>
          <div className={`${styles.kpiIcon} ${badge?.color === 'red' ? styles.kpiIconRed : ''}`}>
            {icon}
          </div>
          {badge && (
            <span className={`${styles.kpiBadge} ${
              badge.color === 'green' ? styles.kpiBadgeGreen
              : badge.color === 'blue' ? styles.kpiBadgeBlue
              : styles.kpiBadgeRed
            }`}>
              {badge.text}
            </span>
          )}
          {sub && <span className={styles.kpiSub}>{sub}</span>}
          <div className={`${styles.kpiValue} ${badge?.color === 'red' ? styles.kpiValueRed : ''}`}>
            {value}
          </div>
          <div className={styles.kpiLabel}>{label}</div>
        </>
      )}
    </div>
  )
}

function stringToColor(str) {
  let hash = 0
  for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash)
  const colors = ['#1A2E6F','#3B82F6','#10B981','#8B5CF6','#F59E0B','#06B6D4']
  return colors[Math.abs(hash) % colors.length]
}
