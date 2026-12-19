import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { memo } from 'react'
import { formatTicketDate } from '../api'
import { PRIORITY_LABELS, type Priority, type Project, type Ticket, type User } from '../types'
import { AvatarStack } from './Avatar'

export const PRIORITY_BADGE: Record<Priority, string> = {
  low: 'bg-prio-low-bg text-prio-low-ink',
  medium: 'bg-prio-med-bg text-prio-med-ink',
  high: 'bg-prio-high-bg text-prio-high-ink',
  urgent: 'bg-prio-urgent-bg text-prio-urgent-ink',
}

/** Memoized: during a drag, App's columns state changes on every
 * drag-over and re-renders the whole board; untouched cards skip the
 * re-render (their ticket objects keep referential identity — only the
 * moved card gets a new object — and onClick is a stable callback from
 * App). The dragged card itself still updates via useSortable's
 * internal transform state, which memo does not block. */
export default memo(function TicketCard({
  ticket,
  users,
  projects,
  onClick,
}: {
  ticket: Ticket
  users: User[]
  projects: Project[]
  onClick: (ticket: Ticket) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: ticket.id,
    // Original: sort 260ms cubic-bezier(0.22,1,0.36,1); place 320ms.
    transition: { duration: 260, easing: 'cubic-bezier(0.22,1,0.36,1)' },
  })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition: transition
      ? `${transition}, opacity 200ms ease-out`
      : 'opacity 200ms ease-out',
  }
  const assignees = ticket.assignee_ids
    .map((id) => users.find((u) => u.id === id))
    .filter((u): u is User => Boolean(u))
  const project = projects.find((p) => p.id === ticket.project_id)
  const done = ticket.status === 'done'
  const dateLabel = formatTicketDate(done ? ticket.completed_at ?? ticket.updated_at : ticket.created_at, done)

  return (
    <article
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onClick={() => onClick(ticket)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          e.preventDefault()
          onClick(ticket)
        }
      }}
      className={`cursor-grab touch-none active:cursor-grabbing ${
        // Original: the dragged card's slot stays at opacity-20.
        isDragging ? 'opacity-20' : ''
      }`}
    >
      {/* Card face on an inner layer so the hover lift (transform) never
          fights the sortable transform on the article; disabled while
          dragging so the slot does not float. */}
      <div
        className={`rounded-card border border-line-card-2 bg-card p-(--tk-card-pad) shadow-card transition-[transform,box-shadow] duration-150 ease-out ${
          isDragging ? '' : 'hover:-translate-y-[2px] hover:shadow-card-hover'
        }`}
      >
      {/* Row 1: code › category ......... overlapping avatars */}
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0 truncate text-[13px] text-muted">
          {ticket.code}
          {ticket.category ? <span className="mx-1 text-faint-3">›</span> : null}
          {ticket.category ? <span>{ticket.category}</span> : null}
        </span>
        <span className="shrink-0">
          <AvatarStack users={assignees} />
        </span>
      </div>
      {/* Row 2: priority + project badges */}
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <span
          className={`rounded-sm2 px-2 py-0.5 text-[11px] font-medium ${PRIORITY_BADGE[ticket.priority]}`}
        >
          {PRIORITY_LABELS[ticket.priority]}
        </span>
        {project && (
          <span className="rounded-sm2 border border-line-strong-2 bg-card px-2 py-0.5 text-[11px] font-medium text-muted">
            {project.name}
          </span>
        )}
      </div>
      {/* Title */}
      <h3 className="mt-2 text-[15px] font-semibold leading-snug text-ink">
        {ticket.title}
      </h3>
      {/* Bottom row: date alone */}
      <div className="mt-2.5 text-xs text-muted">{dateLabel}</div>
      </div>
    </article>
  )
})
