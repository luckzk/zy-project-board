import { useState } from 'react'
import { api, setToken } from '../api'
import type { AuthUser } from '../types'
import Icon from './Icon'

export const DEMO_EMAIL = 'demo@zy-board.local'
export const DEMO_PASSWORD = 'demo1234'

const inputCls =
  'w-full rounded-nav border border-line-soft bg-card px-3 py-2 text-sm text-ink outline-none placeholder:text-static-muted focus:border-accent'

export default function AuthPage({
  mode,
  onModeChange,
  onAuthed,
  dark,
  onToggleDark,
}: {
  mode: 'login' | 'register'
  onModeChange: (mode: 'login' | 'register') => void
  onAuthed: (user: AuthUser) => void
  dark: boolean
  onToggleDark: (origin?: { x: number; y: number }) => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(e?: React.FormEvent) {
    e?.preventDefault()
    setError(null)
    if (mode === 'register' && !name.trim()) {
      setError('请输入姓名')
      return
    }
    if (!email.trim() || !email.includes('@')) {
      setError('请输入正确的邮箱')
      return
    }
    if (password.length < 6) {
      setError('密码至少 6 位')
      return
    }
    setSaving(true)
    try {
      const res =
        mode === 'login'
          ? await api.login(email.trim(), password)
          : await api.register(name.trim(), email.trim(), password)
      setToken(res.token)
      onAuthed(res.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : '请求失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  function fillDemo() {
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
    setError(null)
  }

  return (
    <div className="flex min-h-full flex-col bg-settings-nav text-ink">
      <div className="flex items-center justify-between px-6 py-4">
        <span className="text-sm font-semibold">BoardUI 设计任务</span>
        <button
          onClick={(e) => onToggleDark({ x: e.clientX, y: e.clientY })}
          className="flex h-9 w-9 items-center justify-center rounded-nav border border-line bg-card text-muted hover:bg-hover-auth"
          aria-label={dark ? '切换到浅色' : '切换到深色'}
        >
          <Icon name={dark ? 'sun' : 'moon'} size={18} />
        </button>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="anim-pop-in w-full max-w-md rounded-block border border-line bg-surface p-8 shadow-auth">
          <div className="flex h-12 w-12 items-center justify-center rounded-card btn-primary text-lg font-bold">
            B
          </div>
          <h1 className="mt-4 text-xl font-bold text-ink">
            {mode === 'login' ? '登录看板' : '注册账号'}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {mode === 'login' ? '欢迎回来，登录后继续使用你的项目看板。' : '创建一个账号，开始使用项目看板。'}
          </p>

          <form onSubmit={(e) => void submit(e)} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="mb-1 block text-sm font-medium text-ink-2">
                  姓名
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="例如：张三"
                  autoComplete="name"
                  className={inputCls}
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-2">
                邮箱
              </label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className={inputCls}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-2">
                密码
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="至少 6 位"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className={inputCls}
              />
            </div>

            {error && (
              <div className="rounded-nav bg-danger-bg px-3 py-2 text-sm text-danger-ink">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="h-10 w-full rounded-btn btn-primary text-sm font-medium shadow-btn hover:brightness-95 disabled:opacity-50"
            >
              {saving ? '请稍候…' : mode === 'login' ? '登 录' : '注 册'}
            </button>
          </form>

          <div className="mt-4 text-center text-sm text-muted">
            {mode === 'login' ? (
              <>
                还没有账号？
                <button
                  onClick={() => {
                    onModeChange('register')
                    setError(null)
                  }}
                  className="ml-1 font-medium text-accent hover:underline"
                >
                  去注册
                </button>
              </>
            ) : (
              <>
                已有账号？
                <button
                  onClick={() => {
                    onModeChange('login')
                    setError(null)
                  }}
                  className="ml-1 font-medium text-accent hover:underline"
                >
                  去登录
                </button>
              </>
            )}
          </div>

          <div className="mt-6 rounded-nav bg-inset px-3 py-2.5 text-xs leading-relaxed text-muted">
            演示账号：{DEMO_EMAIL} / {DEMO_PASSWORD}
            <button
              onClick={fillDemo}
              className="ml-2 font-medium text-accent hover:underline"
            >
              一键填入
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
