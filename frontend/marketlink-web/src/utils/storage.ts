export const storage = {
  read<T>(key: string, fallback: T): T {
    try { const value = localStorage.getItem(`marketlink-demo-${key}`); return value ? JSON.parse(value) as T : fallback } catch { return fallback }
  },
  write(key: string, value: unknown) {
    try { localStorage.setItem(`marketlink-demo-${key}`, JSON.stringify(value)) } catch { /* Demo state still works for this session. */ }
  },
}
