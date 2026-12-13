export function formatCurrency(amount: number): string {
  return (
    "₦" +
    (Number.isFinite(amount) ? amount : 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  )
}

/** Invoice dates are stored as "YYYY-MM-DD". Parse them as local dates so they never shift a day. */
export function parseDate(value?: string): Date | null {
  if (!value) return null
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

export function formatDate(value?: string): string {
  const d = parseDate(value)
  return d ? d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "—"
}

export function isOverdue(dueDate: string, status: string): boolean {
  if (status === "Paid") return false
  const d = parseDate(dueDate)
  if (!d) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return d < today
}
