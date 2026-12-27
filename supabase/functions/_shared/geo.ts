const EARTH_RADIUS_M = 6371000

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function isImpossibleJump(
  distanceMeters: number,
  elapsedSeconds: number,
  maxSpeedMps = 150,
): boolean {
  if (elapsedSeconds <= 0) return distanceMeters > 500
  return distanceMeters / elapsedSeconds > maxSpeedMps
}

export function shouldSampleHistory(
  lastSample: { latitude: number; longitude: number; recorded_at: string } | null,
  nextLat: number,
  nextLon: number,
  nextRecordedAtIso: string,
): boolean {
  if (!lastSample) return true
  const dist = haversineMeters(lastSample.latitude, lastSample.longitude, nextLat, nextLon)
  const elapsedSec =
    (Date.parse(nextRecordedAtIso) - Date.parse(lastSample.recorded_at)) / 1000
  return dist >= 100 || elapsedSec >= 300
}
