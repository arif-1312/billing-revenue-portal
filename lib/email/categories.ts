import type { NotificationCategory } from "@/lib/notifications/types"

export const EMAIL_CATEGORY_COPY: Record<
  NotificationCategory,
  { label: string; description: string }
> = {
  PURCHASE_ORDER: {
    label: "Purchase order notifications",
    description:
      "Created, updated, and closed purchase orders, plus renewal and expiry reminders. These are emailed.",
  },
  INVOICE: {
    label: "Invoice notifications",
    description:
      "Invoice creation, updates, overdue balances, pending payments, and payment completion. These are emailed.",
  },
  PAYMENT: {
    label: "Payment notifications",
    description:
      "Upcoming and due-today reminders, overdue balances, and full or partial payments received. These are emailed.",
  },
  CONTRACT: {
    label: "Contract notifications",
    description:
      "Contracts that are expiring soon or have ended. These are emailed.",
  },
  SYSTEM: {
    label: "System notifications",
    description:
      "Account security alerts stay in the portal. Administrative record changes and P&L project updates can be emailed.",
  },
}
