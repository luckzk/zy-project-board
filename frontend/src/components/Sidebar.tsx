import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import Icon, { type IconName } from './Icon'
import { Menu } from './Menu'
import type { MenuItemDef } from './Menu'
import { useMountTransition } from '../lib/useMountTransition'
import type { AuthUser } from '../types'
import type { ThemeName } from '../App'

const NAV: { id: string; label: string; icon: IconName; count?: number }[] = [
  { id: 'home', label: '主页', icon: 'home', count: 152 },
  { id: 'board', label: '项目看板', icon: 'board' },
  { id: 'projects', label: '项目', icon: 'folder' },
  { id: 'marketing', label: '营销', icon: 'megaphone' },
  { id: 'calendar', label: '日历', icon: 'calendar' },
  { id: 'finance', label: '财务', icon: 'chart' },
  { id: 'medical', label: '医疗报告', icon: 'medical' },
  { id: 'ai-chat', label: 'AI 聊天', icon: 'sparkles' },
  { id: 'ai-image', label: 'AI 图像生成', icon: 'image' },
  { id: 'profile', label: '个人资料', icon: 'user' },
]

/** Collapsing label (original dashboard-sidebar-module): labels hide with
 * max-width + opacity + blur(3px) over 300ms ease-in-out. */
function CollapseLabel({ collapsed, children }: { collapsed: boolean; children: ReactNode }) {
  return (
    <span
      className={`flex min-w-0 items-center overflow-hidden transition-[max-width,opacity,filter] duration-300 ease-in-out ${
        collapsed ? 'max-w-0 opacity-0 blur-[3px]' : 'max-w-40 opacity-100 blur-0'
      }`}
    >
      {children}
    </span>
  )
}

export default function Sidebar({
  collapsed,
  onToggleCollapse,
  dark,
  onToggleDark,
  themeName,
  onThemeName,
  mobileOpen,
  onNavigate,
  currentUser,
  onLogout,
  activeView,
}: {
  collapsed: boolean
  onToggleCollapse: () => void
  dark: boolean
  onToggleDark: (origin?: { x: number; y: number }) => void
  themeName: ThemeName
  onThemeName: (name: ThemeName) => void
  mobileOpen: boolean
  onNavigate: (id: string) => void
  currentUser: AuthUser
  onLogout: () => void
  activeView: 'board' | 'projects'
}) {
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [teamMenuOpen, setTeamMenuOpen] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const searchBtnRef = useRef<HTMLButtonElement>(null)
  const teamBtnRef = useRef<HTMLButtonElement>(null)
  // Inline notice for nav items that are not in v1 scope (no toast).
  const [notice, setNotice] = useState<string | null>(null)
  const noticeTimer = useRef<number | null>(null)
  const nav = NAV.filter((n) => n.label.toLowerCase().includes(query.trim().toLowerCase()))
  const mobile = useMountTransition(mobileOpen, 325)

  useEffect(() => {
    return () => {
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current)
    }
  }, [])

  // Cmd/Ctrl+L opens quick search (original dashboard-sidebar-module).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'l') {
        e.preventDefault()
        if (collapsed) onToggleCollapse()
        setSearchOpen(true)
        window.setTimeout(() => searchInputRef.current?.focus(), 60)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [collapsed, onToggleCollapse])

  function showNotice(msg: string) {
    setNotice(msg)
    if (noticeTimer.current) window.clearTimeout(noticeTimer.current)
    noticeTimer.current = window.setTimeout(() => setNotice(null), 2600)
  }

  function handleNav(id: string) {
    if (id === 'board' || id === 'projects') {
      onNavigate(id)
    } else {
      showNotice('该页面不在 v1 范围')
    }
  }

  function closeSearch() {
    setSearchOpen(false)
    setQuery('')
    searchBtnRef.current?.focus()
  }

  const teamItems: MenuItemDef[] = [
    { id: 'team-profile', group: 'Workspace', label: 'View team profile', icon: <Icon name="user" size={16} />, onSelect: () => showNotice('该页面不在 v1 范围') },
    { id: 'folders', group: 'Workspace', label: 'Folders', icon: <Icon name="folder" size={16} />, onSelect: () => showNotice('该页面不在 v1 范围') },
    {
      id: 'messages',
      group: 'Workspace',
      label: (
        <span className="flex w-full items-center justify-between gap-2">
          Messages
          <span className="rounded-full bg-hover-strong px-1.5 py-px text-[11px] font-medium text-muted">94</span>
        </span>
      ),
      icon: <Icon name="inbox" size={16} />,
      onSelect: () => showNotice('该页面不在 v1 范围'),
    },
    { id: 'people', group: 'Workspace', label: 'People', icon: <Icon name="user" size={16} />, onSelect: () => showNotice('该页面不在 v1 范围') },
    { id: 'billing', group: 'Company', label: 'Billing', icon: <Icon name="chart" size={16} />, onSelect: () => showNotice('该页面不在 v1 范围') },
    { id: 'company', group: 'Company', label: 'Company Details', icon: <Icon name="board" size={16} />, onSelect: () => showNotice('该页面不在 v1 范围') },
    { id: 'integrations', group: 'Company', label: 'Integrations', icon: <Icon name="link" size={16} />, onSelect: () => showNotice('该页面不在 v1 范围') },
    { id: 'notifications', group: 'Personal', label: 'Notifications', icon: <Icon name="bell" size={16} />, onSelect: () => showNotice('该页面不在 v1 范围') },
    { id: 'account', group: 'Personal', label: 'Account Details', icon: <Icon name="settings" size={16} />, onSelect: () => showNotice('该页面不在 v1 范围') },
    { id: 'sign-out', group: 'Personal', label: 'Sign out', icon: <Icon name="logout" size={16} />, onSelect: onLogout },
  ]

  const body = (
    <div className="flex h-full flex-col bg-panel">
      {/* User — subtly rounded row, grey avatar + name, collapse icon */}
      <div
        className={`flex items-center rounded-nav px-2 py-2 hover:bg-hover-strong ${
          collapsed ? 'justify-center' : 'gap-2.5'
        }`}
      >
        <button
          onClick={() => collapsed && onToggleCollapse()}
          title={collapsed ? '展开侧边栏' : currentUser.name}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-skeleton-2 text-sm font-semibold text-muted-soft"
        >
          {currentUser.name.slice(0, 1).toUpperCase()}
        </button>
        <CollapseLabel collapsed={collapsed}>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold whitespace-nowrap text-ink">
              {currentUser.name}
            </span>
            <span className="block truncate text-[11px] whitespace-nowrap text-muted">
              {currentUser.email}
            </span>
          </span>
        </CollapseLabel>
        {!collapsed && (
          <button
            onClick={onToggleCollapse}
            title="收起侧边栏"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm2 text-static-muted hover:bg-hover-strong hover:text-hover-ink"
            aria-label="收起侧边栏"
          >
            <Icon name="chevronLeft" size={16} />
          </button>
        )}
      </div>

      {/* Quick search — pill button that expands into an input (original:
          w-full rounded-full bg-chip-deep, ⌘L kbd; Esc closes and refocuses). */}
      <div className="pt-2 pb-2">
        {searchOpen ? (
          <div className="flex items-center gap-2 rounded-full bg-chip-deep p-2">
            <span className="shrink-0 text-muted">
              <Icon name="search" size={18} />
            </span>
            <input
              ref={searchInputRef}
              type="search"
              aria-label="搜索导航"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault()
                  closeSearch()
                }
              }}
              placeholder="搜索导航…"
              className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-static-muted"
            />
            <button
              onClick={closeSearch}
              aria-label="关闭搜索"
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-muted hover:bg-switch-off"
            >
              <Icon name="close" size={14} />
            </button>
          </div>
        ) : (
          <button
            ref={searchBtnRef}
            type="button"
            aria-label="快速搜索"
            title={collapsed ? undefined : '快速搜索'}
            onClick={() => {
              if (collapsed) {
                onToggleCollapse()
                setSearchOpen(true)
                window.setTimeout(() => searchInputRef.current?.focus(), 120)
              } else {
                setSearchOpen(true)
                window.setTimeout(() => searchInputRef.current?.focus(), 0)
              }
            }}
            className={`flex cursor-pointer items-center gap-2 p-2 transition-[width,border-radius,background-color] duration-300 ease-in-out hover:bg-search-hover/55 ${
              collapsed ? 'w-9 rounded-full bg-chip-deep' : 'w-full rounded-full bg-chip-deep'
            }`}
          >
            <span className={`flex min-w-0 items-center gap-2 ${collapsed ? '' : 'flex-1'}`}>
              <Icon name="search" size={18} className="shrink-0 text-muted" />
              <CollapseLabel collapsed={collapsed}>
                <span className="text-sm whitespace-nowrap text-muted">快速搜索</span>
              </CollapseLabel>
            </span>
            <CollapseLabel collapsed={collapsed}>
              <kbd className="rounded border border-line-strong-2 bg-hover-bg px-1 text-[10px] text-muted">
                ⌘L
              </kbd>
            </CollapseLabel>
          </button>
        )}
      </div>

      {/* Nav — 232x38 items, rounded ~10px */}
      <nav className={`flex w-full flex-1 flex-col gap-1 ${collapsed ? '' : 'px-0.5'}`}>
        {nav.map((item) => {
          const active = item.id === activeView
          return (
            <a
              key={item.id}
              href="#"
              onClick={(e) => {
                e.preventDefault()
                handleNav(item.id)
              }}
              title={item.label}
              className={`flex h-[38px] items-center gap-3 rounded-nav px-3 text-sm ${
                active
                  ? 'nav-active font-medium'
                  : 'text-muted hover:bg-hover-strong hover:text-muted-hover'
              } ${collapsed ? 'justify-center px-0' : ''}`}
            >
              <span className="flex h-4 w-4 shrink-0 items-center justify-center">
                <Icon name={item.icon} size={17} />
              </span>
              <CollapseLabel collapsed={collapsed}>
                <span className="flex-1 whitespace-nowrap">{item.label}</span>
                {item.count != null && (
                  <span
                    className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      active ? 'bg-(--tk-nav-count-bg) text-(--tk-nav-count-ink)' : 'bg-hover-strong text-muted'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </CollapseLabel>
            </a>
          )
        })}
        {nav.length === 0 && !collapsed && (
          <div className="px-3 py-2 text-xs text-muted">没有匹配的导航</div>
        )}
        {notice && !collapsed && (
          <div className="anim-fade-in px-3 pt-1 text-xs text-muted">{notice}</div>
        )}
      </nav>

      {/* Bottom */}
      <div className="flex w-full shrink-0 flex-col gap-3">
        <div className="flex w-full flex-col gap-1">
          {/* Visual theme (round 15): boardui = original look (default),
              movexa = warm reskin. Orthogonal to light/dark below. */}
          {!collapsed ? (
            <div className="relative flex rounded-full bg-track p-0.5" role="group" aria-label="外观主题">
              <span
                className={`absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-thumb shadow-btn transition-transform duration-200 ease-out ${
                  themeName === 'movexa' ? 'translate-x-full' : 'translate-x-0'
                }`}
              />
              <button
                onClick={() => onThemeName('boardui')}
                aria-pressed={themeName === 'boardui'}
                className={`relative z-10 flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium ${
                  themeName === 'boardui' ? 'text-ink' : 'text-muted'
                }`}
              >
                BoardUI
              </button>
              <button
                onClick={() => onThemeName('movexa')}
                aria-pressed={themeName === 'movexa'}
                className={`relative z-10 flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium ${
                  themeName === 'movexa' ? 'text-ink' : 'text-muted'
                }`}
              >
                Movexa
              </button>
            </div>
          ) : (
            <button
              onClick={() => onThemeName(themeName === 'movexa' ? 'boardui' : 'movexa')}
              title={themeName === 'movexa' ? '切换到 BoardUI 外观' : '切换到 Movexa 外观'}
              className="flex w-full items-center justify-center rounded-nav px-3 py-2 text-sm text-muted hover:bg-hover-strong"
            >
              <span className="flex h-4 w-4 items-center justify-center">
                <Icon name="sparkles" size={17} />
              </span>
            </button>
          )}
          {!collapsed ? (
            <div className="relative flex rounded-full bg-track p-0.5">
              <span
                className={`absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-thumb shadow-btn transition-transform duration-200 ease-out ${
                  dark ? 'translate-x-full' : 'translate-x-0'
                }`}
              />
              <button
                onClick={(e) => dark && onToggleDark({ x: e.clientX, y: e.clientY })}
                className={`relative z-10 flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium ${
                  !dark ? 'text-ink' : 'text-muted'
                }`}
              >
                <Icon name="sun" size={14} /> 浅色
              </button>
              <button
                onClick={(e) => !dark && onToggleDark({ x: e.clientX, y: e.clientY })}
                className={`relative z-10 flex flex-1 items-center justify-center gap-1.5 rounded-full py-1.5 text-xs font-medium ${
                  dark ? 'text-ink' : 'text-muted'
                }`}
              >
                <Icon name="moon" size={14} /> 深色
              </button>
            </div>
          ) : (
            <button
              onClick={(e) => onToggleDark({ x: e.clientX, y: e.clientY })}
              title={dark ? '切换到浅色' : '切换到深色'}
              className="flex w-full items-center justify-center rounded-nav px-3 py-2 text-sm text-muted hover:bg-hover-strong"
            >
              <span className="flex h-4 w-4 items-center justify-center">
                <Icon name={dark ? 'sun' : 'moon'} size={17} />
              </span>
            </button>
          )}
        </div>
        <nav className="flex w-full flex-col gap-1">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault()
              showNotice('该页面不在 v1 范围')
            }}
            title="支持"
            className={`flex h-[38px] items-center gap-3 rounded-nav px-3 text-sm text-muted hover:bg-hover-strong hover:text-muted-hover ${
              collapsed ? 'justify-center px-0' : ''
            }`}
          >
            <span className="flex h-4 w-4 shrink-0 items-center justify-center">
              <Icon name="help" size={17} />
            </span>
            <CollapseLabel collapsed={collapsed}>
              <span className="whitespace-nowrap">支持</span>
            </CollapseLabel>
          </a>
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault()
              onNavigate('settings')
            }}
            title="设置"
            className={`flex h-[38px] items-center gap-3 rounded-nav px-3 text-sm text-muted hover:bg-hover-strong hover:text-muted-hover ${
              collapsed ? 'justify-center px-0' : ''
            }`}
          >
            <span className="flex h-4 w-4 shrink-0 items-center justify-center">
              <Icon name="settings" size={17} />
            </span>
            <CollapseLabel collapsed={collapsed}>
              <span className="whitespace-nowrap">设置</span>
            </CollapseLabel>
          </a>
        </nav>
        {/* Team — card is the trigger of a 265px popup menu (original). */}
        {collapsed ? (
          <button
            ref={teamBtnRef}
            onClick={() => setTeamMenuOpen((v) => !v)}
            title="Board 团队"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-skeleton-2 text-sm font-semibold text-muted-soft hover:bg-hover-strong-3"
          >
            B
          </button>
        ) : (
          <button
            ref={teamBtnRef}
            onClick={() => setTeamMenuOpen((v) => !v)}
            className="rounded-card bg-team px-3 py-2.5 text-left text-[11px] leading-relaxed text-muted hover:bg-track-2"
          >
            <div className="font-medium text-ink-2">Board 团队</div>
            hi@boardui.com
          </button>
        )}
        <Menu open={teamMenuOpen} onClose={() => setTeamMenuOpen(false)} anchorRef={teamBtnRef} width={265} items={teamItems} />
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar — floating card: inset ~12px, rounded-shell 24px,
          260px wide (60px collapsed), shadow-sidebar token, 300ms width
          transition (original dashboard-sidebar-module). */}
      <aside
        className={`m-3 hidden shrink-0 overflow-hidden rounded-shell border border-line-card bg-panel shadow-sidebar transition-[width] duration-300 ease-in-out md:block ${
          collapsed ? 'w-[60px] px-[11px] py-3' : 'w-[260px] p-3'
        }`}
      >
        {body}
      </aside>
      {/* Mobile sidebar — same floating card, scale .94 -> 1 + fade, 0.325s
          ease [.42,0,.58,1] (original mobile-nav-module). The overlay lives
          in App, over the shifted main content. */}
      {mobile.mounted && (
        <aside
          className={`fixed inset-y-3 left-3 z-40 w-[260px] overflow-hidden rounded-shell border border-line-card bg-panel p-3 shadow-sidebar md:hidden ${
            mobile.visible ? 'anim-mobile-sidebar-in' : 'anim-mobile-sidebar-out'
          }`}
        >
          {body}
        </aside>
      )}
    </>
  )
}
