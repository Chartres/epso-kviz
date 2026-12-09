import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { AuthProvider } from '@/auth/AuthContext'
import { AppProvider } from '@/app/AppContext'
import { App } from '@/App'
import { saveProgress } from '@/domain/storage'
import { todayStr } from '@/lib/date'
import { emptyProgress, recordAnswer } from '@/domain/progress'

describe('HomeScreen review count', () => {
  it('ignores answers to questions no longer in the bank', async () => {
    saveProgress(recordAnswer(emptyProgress(), 9_999_999, false, 1))
    render(
      <AuthProvider>
        <AppProvider>
          <App />
        </AppProvider>
      </AuthProvider>,
    )
    await screen.findByTestId('stat-answered')
    expect(screen.queryByRole('button', { name: /Review mistakes/ })).toBeNull()
  })
})

describe('HomeScreen streak', () => {
  const renderHome = async (current: number) => {
    const p = emptyProgress()
    saveProgress({ ...p, streak: { current, best: current, lastDate: todayStr() } })
    render(
      <AuthProvider>
        <AppProvider>
          <App />
        </AppProvider>
      </AuthProvider>,
    )
    await screen.findByTestId('stat-answered')
    return screen.getByTestId('streak')
  }

  it('says "3 days in a row" in words, no triangle', async () => {
    const el = await renderHome(3)
    expect(el.textContent).toBe('3days in a row')
    expect(el.textContent).not.toContain('▲')
  })

  it('uses the singular for one day', async () => {
    expect((await renderHome(1)).textContent).toBe('1day in a row')
  })

  it('keeps showing 0 days when there is no streak', async () => {
    expect((await renderHome(0)).textContent).toBe('0days in a row')
  })
})
