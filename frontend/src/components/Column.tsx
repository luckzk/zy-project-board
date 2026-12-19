import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useDroppable } from '@dnd-kit/core'
import { useEffect, useRef, useState } from 'react'
import type { BoardColumn, Project, Ticket, TicketStatus, User } from '../types'
import TicketCard from './TicketCard'
import Icon from './Icon'

/** Card add/remove slot (original: framer-motion 320ms; framer-motion is
 * not a dependency, so this is a CSS equivalent — grid-template-rows
 * 0fr -> 1fr for the height, opacity + scale + blur on the inner wrapper).
 * A removed card keeps its key in the same list while it collapses, so
 * React reuses the DOM node and the transition runs. */
function CardSlot({
  entering,
  leaving,
  staggerDelay,
  children,
}: {
  entering?: boolean
  leaving?: boolean
  /** First-paint / page-switch stagger (round 15); capped by caller. */
  staggerDelay?: number
  children: React.ReactNode
}) {
  const [started, setStarted] = useState(!entering)
  useEffect(() => {
    if (!entering) return
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setStarted(true)))
    return () => cancelAnimationFrame(raf)
  }, [entering])
  return (
    <div
      className={`card-slot ${leaving ? 'card-slot-leaving' : ''} ${entering && !started ? 'card-slot-entering' : ''} ${staggerDelay != null && !leaving ? 'stagger-in' : ''}`}
      style={staggerDelay != null && !leaving ? { animationDelay: `${staggerDelay}ms` } : undefined}
    >
      <div className="card-slot-inner">{children}</div>
    </div>
  )
}

/** Empty-column illustration (original column-module): 170x146, three
 * stacked cards animating in with stagger, caption "No issues here". */
function EmptyColumnIllustration() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" role="status">
      <div className="relative h-[146px] w-[170px]">
        <div className="absolute top-[18px] left-[15px] h-[103px] w-[140px] rounded-panel bg-empty-bg" />
        <svg className="absolute top-[41px] left-[64px] h-[35px] w-[42px] overflow-visible" viewBox="0 0 42 35">
          <g className="empty-anim-card" style={{ animationDelay: '0.72s' }}>
            <rect x="6" y="18" width="30" height="17" rx="3.5" className="fill-fill-1" />
          </g>
          <g className="empty-anim-card" style={{ animationDelay: '0.57s' }}>
            <rect x="3" y="12" width="36" height="19" rx="4" className="fill-fill-2" />
          </g>
          <g className="empty-anim-front">
            <rect width="42" height="27" rx="5" className="fill-fill-3" />
            <rect x="3" y="10" width="14" height="3" rx="1.5" opacity="0.4" className="empty-anim-line fill-fill-4" style={{ animationDelay: '0.32s', ['--empty-line-w' as string]: '14px' }} />
            <rect x="35" y="3" width="4" height="4" rx="2" opacity="0.4" className="fill-fill-4" />
            <rect x="3" y="15" width="31" height="3" rx="1.5" opacity="0.4" className="empty-anim-line fill-fill-4" style={{ animationDelay: '0.42s', ['--empty-line-w' as string]: '31px' }} />
            <rect x="3" y="20" width="31" height="3" rx="1.5" opacity="0.4" className="empty-anim-line fill-fill-4" style={{ animationDelay: '0.52s', ['--empty-line-w' as string]: '31px' }} />
          </g>
        </svg>
        <div className="absolute top-[87px] left-0 w-full text-center text-[13px] font-medium text-faint">
          No issues here
        </div>
      </div>
    </div>
  )
}

export default function Column({
  column,
  columnIndex = 0,
  users,
  projects,
  onCardClick,
  onAddTicket,
  wideFill,
  exitingTickets = [],
  enteringIds = new Set<number>(),
}: {
  column: BoardColumn
  columnIndex?: number
  users: User[]
  projects: Project[]
  onCardClick: (ticket: Ticket) => void
  onAddTicket: (status: TicketStatus) => void
  wideFill?: boolean
  /** Tickets removed from this column that are still collapsing out. */
  exitingTickets?: Ticket[]
  /** Ids of tickets added to this column that are still growing in. */
  enteringIds?: Set<number>
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `column-${column.status}` })
  const scrollRef = useRef<HTMLDivElement>(null)
  const fadeRef = useRef<HTMLDivElement | null>(null)
  const fadeRaf = useRef(0)
  // Top fade opacity = scrollTop / 24 (original). Written straight to
  // the fade layer's style inside a rAF — never through React state,
  // so scrolling no longer re-renders the whole column on every tick.
  const onScroll = () => {
    if (fadeRaf.current) return
    fadeRaf.current = requestAnimationFrame(() => {
      fadeRaf.current = 0
      const el = fadeRef.current
      const sc = scrollRef.current
      if (!el || !sc) return
      el.style.opacity = String(Math.min(1, sc.scrollTop / 24))
    })
  }
  useEffect(() => () => cancelAnimationFrame(fadeRaf.current), [])
  const isEmpty = column.tickets.length === 0 && exitingTickets.length === 0

  return (
    <section
      style={{ animationDelay: `${columnIndex * 45}ms` }}
      className={`stagger-in flex h-full flex-col rounded-panel bg-panel pt-3 transition-[box-shadow,background-color] duration-150 ease-out ${
        wideFill ? 'min-w-[273px] flex-1' : 'w-[273px] shrink-0'
      } ${
        isOver
          ? 'bg-over-bg ring-2 ring-over-ring ring-inset'
          : ''
      }`}
    >
      <header className="flex items-center gap-1 px-3 pb-2">
        <h2 className="text-[15px] font-semibold text-ink">{column.label}</h2>
        <span className="text-[13px] text-muted">
          {column.count}/{column.total}
        </span>
        <span className="flex-1" />
        {/* Original: the column "…" is decorative, no menu. */}
        <button
          type="button"
          aria-label={`${column.label} 选项`}
          className="flex h-6 w-6 items-center justify-center rounded-sm2 text-muted hover:bg-chip hover:text-ink"
        >
          <Icon name="dots" size={16} />
        </button>
        <button
          onClick={() => onAddTicket(column.status)}
          className="flex h-6 w-6 items-center justify-center rounded-sm2 text-muted hover:bg-chip hover:text-ink"
          aria-label={`在${column.label}添加票据`}
        >
          <Icon name="plus" size={16} />
        </button>
      </header>
      <div className="relative flex min-h-[120px] flex-1 flex-col">
        <div
          ref={(el) => {
            setNodeRef(el)
            scrollRef.current = el
          }}
          onScroll={onScroll}
          className="flex flex-1 flex-col gap-(--tk-card-gap) overflow-y-auto px-(--tk-col-pad) pb-1"
        >
          <SortableContext
            items={[...column.tickets, ...exitingTickets].map((t) => t.id)}
            strategy={verticalListSortingStrategy}
          >
            {column.tickets.map((ticket, i) => (
              <CardSlot
                key={ticket.id}
                entering={enteringIds.has(ticket.id)}
                staggerDelay={Math.min(120 + columnIndex * 45 + i * 35, 340)}
              >
                <TicketCard ticket={ticket} users={users} projects={projects} onClick={onCardClick} />
              </CardSlot>
            ))}
            {exitingTickets.map((ticket) => (
              <CardSlot key={ticket.id} leaving>
                <TicketCard ticket={ticket} users={users} projects={projects} onClick={onCardClick} />
              </CardSlot>
            ))}
          </SortableContext>
          {isEmpty && <EmptyColumnIllustration />}
        </div>
        {/* Original: a frosted fade at the top of a scrolled column.
            The fade itself is a plain background gradient (cheap); the
            two backdrop-blur layers the original stacks on top of it
            re-composite on every scroll frame, so they are dropped —
            the gradient alone still fades the cards sliding under the
            top edge. Opacity is set directly on this layer (see
            onScroll); it starts at 0. */}
        <div
          ref={fadeRef}
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-6 bg-gradient-to-b from-panel to-transparent"
          style={{ opacity: 0 }}
        />
      </div>
    </section>
  )
}
