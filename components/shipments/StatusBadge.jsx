const STATUS_CONFIG = {
  in_transit:   { label: 'In Transit',   cls: 'badge-transit'   },
  delayed:      { label: 'Delayed',      cls: 'badge-delayed'   },
  delivered:    { label: 'Delivered',    cls: 'badge-delivered' },
  customs:      { label: 'Customs Clear',cls: 'badge-customs'   },
  loading:      { label: 'Loading',      cls: 'badge-loading'   },
  pending:      { label: 'Pending',      cls: 'badge-pending'   },
  at_sea:       { label: 'At Sea',       cls: 'badge-at-sea'    },
  ordered:      { label: 'Ordered',      cls: 'badge-ordered'   },
  in_warehouse: { label: 'In Warehouse', cls: 'badge-ordered'   },
}

export default function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || { label: status, cls: 'badge-ordered' }
  return (
    <span className={`badge ${cfg.cls}`}>
      <span className="badge-dot" />
      {cfg.label}
    </span>
  )
}
