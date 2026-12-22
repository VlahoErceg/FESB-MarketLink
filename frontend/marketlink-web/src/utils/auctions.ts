export function auctionTimeRemaining(endTime: string, now: number) {
  const milliseconds = new Date(endTime).getTime() - now
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) return 'Završena'
  const seconds = Math.floor(milliseconds / 1000)
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainingSeconds = seconds % 60
  if (days > 0) return `${days} d ${hours} h`
  if (hours > 0) return `${hours} h ${minutes} min`
  return `${minutes} min ${remainingSeconds} s`
}
