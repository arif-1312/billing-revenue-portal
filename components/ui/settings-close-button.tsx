"use client"

import { useRouter } from "next/navigation"
import { X } from "lucide-react"

import { Button } from "@/components/ui/button"

export function SettingsCloseButton({
  onClose,
  ariaLabel = "Close page",
}: {
  onClose?: () => void
  ariaLabel?: string
}) {
  const router = useRouter()

  const closePage = () => {
    const hasInternalReferrer =
      !document.referrer ||
      new URL(document.referrer).origin === window.location.origin

    if (window.history.length > 1 && hasInternalReferrer) {
      router.back()
      return
    }

    router.push("/admin/home")
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={ariaLabel}
      onClick={onClose ?? closePage}
      className="size-11 rounded-xl border-2 border-primary/50 bg-primary/10 text-primary shadow-sm transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
    >
      <X className="size-5" strokeWidth={2.5} aria-hidden="true" />
    </Button>
  )
}
