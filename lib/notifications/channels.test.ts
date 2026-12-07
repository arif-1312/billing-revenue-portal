import { describe, expect, it } from "vitest"

import { emailIntentFor } from "./channels"

describe("notification email intent", () => {
  it("emails purchase-order, invoice, payment, contract, and P&L events", () => {
    const purchaseOrder = emailIntentFor("PO_CREATED")
    const project = emailIntentFor("PL_UPDATED")

    expect(purchaseOrder.emailEligible).toBe(true)
    expect(purchaseOrder.emailStatus).toBe("PENDING")
    expect(project.emailEligible).toBe(true)
    expect(project.emailTemplateKey).toBe("pl_updated")
    for (const eventType of [
      "PO_EXPIRY_45_DAYS",
      "PO_EXPIRY_30_DAYS",
      "PO_EXPIRY_15_DAYS",
      "PO_EXPIRY_7_DAYS",
      "PO_EXPIRY_EXPIRED",
      "PAYMENT_OVERDUE",
      "PAYMENT_DUE_TODAY",
      "PAYMENT_DUE_SOON",
      "PAYMENT_RECEIVED",
      "PAYMENT_PARTIAL",
      "INVOICE_CREATED",
      "INVOICE_UPDATED",
      "INVOICE_OVERDUE",
      "INVOICE_PAYMENT_PENDING",
      "INVOICE_FULLY_PAID",
      "INVOICE_PARTIALLY_PAID",
      "CONTRACT_EXPIRING_SOON",
      "CONTRACT_EXPIRED",
      "SYSTEM_RECORD_CHANGE",
    ]) {
      expect(emailIntentFor(eventType).emailEligible, eventType).toBe(true)
    }
  })

  it("emails standing payment-pending reminders", () => {
    expect(emailIntentFor("INVOICE_PAYMENT_PENDING").emailEligible).toBe(true)
    expect(emailIntentFor("INVOICE_PAYMENT_PENDING").emailStatus).toBe("PENDING")
  })

  it("does not email security or email-delivery failure alerts", () => {
    expect(emailIntentFor("SYSTEM_EMAIL_FAILURE").emailEligible).toBe(false)
    expect(emailIntentFor("SYSTEM_PASSWORD").emailEligible).toBe(false)
  })
})
