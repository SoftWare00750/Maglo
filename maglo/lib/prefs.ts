import { account } from "./appwrite"

export interface Wallet {
  id: string
  name: string
  type: "Bank" | "Cash" | "Card" | "Mobile Money" | "Savings"
  balance: number
  note?: string
}

export interface NotificationPrefs {
  invoicePaid: boolean
  dueReminders: boolean
  weeklySummary: boolean
}

/**
 * Extra per-user data. It lives in the Appwrite account "prefs" object, so it
 * needs no database collection and is private to the signed-in user.
 */
export interface UserPrefs {
  phone?: string
  company?: string
  bio?: string
  wallets?: Wallet[]
  defaultVat?: number
  notifications?: NotificationPrefs
}

export const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  invoicePaid: true,
  dueReminders: true,
  weeklySummary: false,
}

/** Merge into the existing prefs (Appwrite's updatePrefs replaces the whole object). */
export async function savePrefs(partial: Partial<UserPrefs>): Promise<void> {
  const current = await account.getPrefs()
  await account.updatePrefs({ ...current, ...partial })
}
