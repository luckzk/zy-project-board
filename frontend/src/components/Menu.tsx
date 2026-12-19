/** Shared dropdown menu (original menu-module).
 * w-220px, rounded-14px, p-1; item rounded-10px px-2 py-1.5; selected item
 * gets a check on the right; multi-select variant shows a checkbox on the
 * left. Opens with the 150ms blur+scale-95 pop animation. Rendered in a
 * portal so it is never clipped by a scrolling container (e.g. the ticket
 * drawer); repositions on scroll/resize and flips above the anchor when
 * there is not enough room below. */
import { createPortal } from 'react-dom'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { Avatar } from './Avatar'
import Icon from './Icon'
import type { User } from '../types'

export interface MenuItemDef {
  id: string
  label: ReactNode
  icon?: ReactNode
  avatarUser?: User
  selected?: boolean
  checked?: boolean
  disabled?: boolean
  danger?: boolean
  /** Keep the menu open after selecting (multi-select checkboxes). */
  keepOpen?: boolean
  /** Group label rendered above the first item of the group. */
  group?: string
  onSelect: () => void
}

interface MenuProps {
  open: boolean
  onClose: () => void
  anchorRef: RefObject<HTMLElement | null>
  width?: number
  align?: 'left' | 'right'
  items: MenuItemDef[]
  footer?: ReactNode
  zIndex?: number
  /** Loading state: renders skeleton option rows instead of items. */
  loading?: boolean
}

export function Menu({ open, onClose, anchorRef, width = 220, align = 'left', items, footer, zIndex = 120, loading = false }: MenuProps) {
  const [pos, setPos] = useState<{ top: number; left: number; flip: boolean } | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!open) return
    const measure = () => {
      const anchor = anchorRef.current
      if (!anchor) return
      const r = anchor.getBoundingClientRect()
      const gap = 4
      const estHeight = Math.min(items.length * 34 + (footer ? 40 : 0) + 8, 320)
      const flip = r.bottom + gap + estHeight > window.innerHeight && r.top - gap - estHeight > 8
      const top = flip ? Math.max(8, r.top - gap - estHeight) : Math.min(r.bottom + gap, window.innerHeight - 8)
      let left = align === 'right' ? r.right - width : r.left
      left = Math.max(8, Math.min(left, window.innerWidth - width - 8))
      setPos({ top, left, flip })
    }
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [open, anchorRef, align, width, items.length, footer])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      }
    }
    const onPointer = (e: PointerEvent) => {
      const target = e.target as Node
      if (menuRef.current?.contains(target)) return
      if (anchorRef.current?.contains(target)) return
      onClose()
    }
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onPointer, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onPointer, true)
    }
  }, [open, onClose, anchorRef])

  if (!open || !pos) return null

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      className="anim-pop-in fixed rounded-pop border border-line bg-popover p-1 shadow-pop"
      style={{ top: pos.top, left: pos.left, width, zIndex, maxHeight: 320, overflowY: 'auto' }}
    >
      {loading ? (
        <div className="p-1" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-2 px-2 py-1.5">
              <span className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-field" />
              <span className="min-w-0 flex-1">
                <span className="block h-3.5 w-24 animate-pulse rounded bg-field" />
                <span className="mt-1 block h-3 w-32 animate-pulse rounded bg-field" />
              </span>
            </div>
          ))}
        </div>
      ) : (
        (() => {
          let lastGroup: string | undefined
          return items.map((item) => {
          const groupLabel = item.group !== undefined && item.group !== lastGroup ? item.group : null
          lastGroup = item.group
          return (
            <div key={item.id}>
              {groupLabel && (
                <div className="px-2 pt-2 pb-1 text-[11px] font-medium text-muted">{groupLabel}</div>
              )}
              <button
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  item.onSelect()
                  if (!item.keepOpen) onClose()
                }}
                className={`flex w-full items-center gap-2 rounded-nav px-2 py-1.5 text-left text-[13px] transition-colors ${
                  item.danger ? 'text-danger-2-ink hover:bg-alert-bg-2' : 'text-ink-soft hover:bg-hover-bg'
                } ${item.disabled ? 'pointer-events-none opacity-40' : ''}`}
              >
                {item.checked !== undefined && (
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border ${
                      item.checked
                        ? 'border-transparent bg-check-bg text-check-ink'
                        : 'border-line-strong'
                    }`}
                  >
                    {item.checked && <Icon name="check" className="h-3 w-3" />}
                  </span>
                )}
                {item.avatarUser && (
                  <span className="flex shrink-0 items-center">
                    <Avatar user={item.avatarUser} size={18} />
                  </span>
                )}
                {item.icon && <span className="flex shrink-0 items-center text-faint-2">{item.icon}</span>}
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.selected && <Icon name="check" className="h-4 w-4 shrink-0 text-ink-check" />}
              </button>
            </div>
          )
        })
        })()
      )}
      {footer}
    </div>,
    document.body,
  )
}
