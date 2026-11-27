/**
 * Cloud storage in Firestore: users/{uid}/years/{yyyy} = { days: { "MMDD": mask }, updatedAt }.
 * This module (and the Firestore SDK) is only downloaded once someone signs in.
 */
import {
  deleteField,
  doc,
  getDoc,
  getFirestore,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  serverTimestamp,
  setDoc,
  type Firestore,
} from 'firebase/firestore'
import { app } from './firebase'
import { sanitize, type DaysMap, type SnapshotMeta, type YearStore } from './store'

let db: Firestore | null = null

function getDb(): Firestore {
  if (db) return db
  if (!app) throw new Error('Firebase is not configured')
  try {
    // Offline cache shared across tabs: ticks made offline are queued and synced later.
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    })
  } catch {
    db = getFirestore(app)
  }
  return db
}

export class CloudStore implements YearStore {
  readonly kind = 'cloud' as const
  private readonly db: Firestore
  private readonly uid: string

  constructor(uid: string) {
    this.db = getDb()
    this.uid = uid
  }

  private ref(year: number) {
    return doc(this.db, 'users', this.uid, 'years', String(year))
  }

  subscribe(year: number, onData: (days: DaysMap, meta: SnapshotMeta) => void, onError: (err: unknown) => void) {
    // Firestore applies local writes to snapshots immediately (latency compensation),
    // so the UI stays optimistic and also picks up changes from other devices live.
    return onSnapshot(
      this.ref(year),
      { includeMetadataChanges: true },
      (snap) => onData(sanitize(snap.data()?.days), { pending: snap.metadata.hasPendingWrites }),
      onError,
    )
  }

  async setDay(year: number, key: string, mask: number) {
    await setDoc(
      this.ref(year),
      { days: { [key]: mask > 0 ? mask : deleteField() }, updatedAt: serverTimestamp() },
      { merge: true },
    )
  }

  /** Merge (bitwise OR) a map into the year document; used when importing device-only data. */
  async mergeYear(year: number, days: DaysMap) {
    const snap = await getDoc(this.ref(year))
    const current = sanitize(snap.data()?.days)
    const merged: DaysMap = {}
    for (const [k, v] of Object.entries(days)) merged[k] = (current[k] ?? 0) | v
    if (Object.keys(merged).length === 0) return
    await setDoc(this.ref(year), { days: merged, updatedAt: serverTimestamp() }, { merge: true })
  }
}
