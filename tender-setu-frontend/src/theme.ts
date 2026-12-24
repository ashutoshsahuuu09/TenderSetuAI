export type Theme = 'light' | 'dark'

export function getInitialTheme(): Theme {
  const saved = localStorage.getItem('tendersetu-theme')
  if (saved === 'light' || saved === 'dark') return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  localStorage.setItem('tendersetu-theme', theme)
  document.documentElement.style.colorScheme = theme
}
