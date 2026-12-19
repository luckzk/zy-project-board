import { useEffect, useState } from 'react'
import { api, setToken } from '../api'
import type { AuthUser } from '../types'
import Icon from './Icon'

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
  // Self-registration is closed by default (round 16). Ask the
  // backend whether it is open; until it answers — and if the
  // request fails — treat it as closed and show no register entry.
  const [allowRegister, setAllowRegister] = useState(false)
  useEffect(() => {
    let cancelled = false
    api
      .authConfig()
      .then((cfg) => {
        if (!cancelled) setAllowRegister(cfg.allow_register)
      })
      .catch(() => {
        // keep closed; the login form itself still works
      })
    return () => {
      cancelled = true
    }
  }, [])
  const view = allowRegister ? mode : 'login'

  async function submit(e?: React.FormEvent) {
    e?.preventDefault()
    setError(null)
    if (view === 'register' && !name.trim()) {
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
        view === 'login'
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
            {view === 'login' ? '登录看板' : '注册账号'}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {view === 'login' ? '欢迎回来，登录后继续使用你的项目看板。' : '创建一个账号，开始使用项目看板。'}
          </p>

          <form onSubmit={(e) => void submit(e)} className="mt-6 space-y-4">
            {view === 'register' && (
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
                autoComplete={view === 'login' ? 'current-password' : 'new-password'}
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
              {saving ? '请稍候…' : view === 'login' ? '登 录' : '注 册'}
            </button>
          </form>

          {allowRegister && (
            <div className="mt-4 text-center text-sm text-muted">
              {view === 'login' ? (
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
          )}
        </div>
      </div>
    </div>
  )
}
