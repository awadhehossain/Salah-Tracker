import { CloudSun, MoonStar, Sun, Sunrise, Sunset, type LucideIcon } from 'lucide-react'
import type { PrayerId } from './prayers'

export const PRAYER_ICONS: Record<PrayerId, LucideIcon> = {
  fajr: Sunrise,
  dhuhr: Sun,
  asr: CloudSun,
  maghrib: Sunset,
  isha: MoonStar,
}
