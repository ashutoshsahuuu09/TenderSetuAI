import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { attachAuthHandlers } from '../services/api'

interface AuthState {
  accessToken: string | null
  refreshToken: string | null
  email: string | null
  fullName: string | null
  setSession: (accessToken: string, refreshToken: string, email: string, fullName?: string) => void
  setTokens: (tokens: { accessToken: string; refreshToken: string }) => void
  clearSession: () => void
}

export const useAuthStore = create<AuthState>()(persist((set) => ({
  accessToken: null,
  refreshToken: null,
  email: null,
  fullName: null,
  setSession: (accessToken, refreshToken, email, fullName) =>
    set({ accessToken, refreshToken, email, fullName: fullName || null }),
  setTokens: ({ accessToken, refreshToken }) => set({ accessToken, refreshToken }),
  clearSession: () => set({ accessToken: null, refreshToken: null, email: null, fullName: null }),
}), {
  name: 'tendersetu-auth',
  partialize: ({ accessToken, refreshToken, email, fullName }) => ({
    accessToken, refreshToken, email, fullName,
  }),
}))

attachAuthHandlers({
  read: () => {
    const { accessToken, refreshToken } = useAuthStore.getState()
    return { accessToken, refreshToken }
  },
  write: (tokens) => useAuthStore.getState().setTokens(tokens),
  clear: () => useAuthStore.getState().clearSession(),
})
