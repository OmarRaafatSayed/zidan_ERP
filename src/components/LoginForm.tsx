'use client'
import { useState } from 'react'
import { LogIn } from 'lucide-react'
import { useAuth } from '@/lib/AuthContext'
import { useLocale } from '@/lib/LocaleContext'
import { btnPrimary, inputStyle, labelStyle } from '@/lib/styles'

export default function LoginForm() {
  const { login } = useAuth()
  const { t, dir } = useLocale()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading,  setLoading]  = useState(false)
  const [error,    setError]    = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const ok = await login(username, password)
      if (!ok) setError(t('login_error'))
    } catch {
      setError(t('login_error_gen'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} dir={dir} style={{
      backgroundColor: 'var(--bg-card)', borderRadius: '12px',
      padding: '2rem', maxWidth: '400px', margin: '0 auto',
      border: '1px solid var(--border-default)', width: '100%',
    }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <div style={{
          width: '56px', height: '56px', margin: '0 auto 1rem',
          borderRadius: '14px', backgroundColor: 'var(--accent)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ color: 'var(--text-on-volt)', fontWeight: 900, fontSize: '1.75rem' }}>Z</span>
        </div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
          {t('login_title')}
        </h1>
        <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          {t('login_subtitle')}
        </p>
      </div>

      {error && (
        <div style={{
          backgroundColor: 'var(--status-danger-bg)', color: 'var(--status-danger-text)',
          padding: '0.75rem 1rem', borderRadius: '8px',
          marginBottom: '1.5rem', fontSize: '0.875rem', textAlign: 'center',
        }}>
          {error}
        </div>
      )}

      <div style={{ marginBottom: '1rem' }}>
        <label style={labelStyle}>{t('login_username')}</label>
        <input
          type="text" value={username} onChange={e => setUsername(e.target.value)}
          placeholder="admin" required dir="ltr" style={inputStyle}
        />
      </div>

      <div style={{ marginBottom: '1.5rem' }}>
        <label style={labelStyle}>{t('login_password')}</label>
        <input
          type="password" value={password} onChange={e => setPassword(e.target.value)}
          placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" required style={inputStyle}
        />
      </div>

      <button type="submit" disabled={loading} style={{
        ...btnPrimary, width: '100%',
        opacity: loading ? 0.6 : 1, cursor: loading ? 'not-allowed' : 'pointer',
      }}>
        <LogIn size={18} strokeWidth={2.5} />
        {loading ? t('login_loading') : t('login_btn')}
      </button>

      <div style={{
        marginTop: '1.5rem', fontSize: '0.75rem', color: 'var(--text-muted)',
        textAlign: 'center', lineHeight: 1.6,
      }}>
        {t('login_hint_user')}: <strong style={{ color: 'var(--text-secondary)' }}>admin</strong>
        {'  Â·  '}
        {t('login_hint_pass')}: <strong style={{ color: 'var(--text-secondary)' }}>admin123</strong>
      </div>
    </form>
  )
}
