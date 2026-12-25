import { FC, ReactNode } from "react"
import { cn } from "@/lib/utils"
import type { PopupStatusTone } from "@/lib/popup/types"

export type StatusTone = PopupStatusTone

const STATUS_CLASSES: Record<StatusTone, string> = {
    live: "bg-emerald-100 text-emerald-900",
    planned: "bg-sky-100 text-sky-900",
    warning: "bg-amber-100 text-amber-900",
    muted: "bg-muted text-muted-foreground",
}

export const StatusPill: FC<{ tone: StatusTone; children: ReactNode }> = ({ tone, children }) => (
    <span className={cn("px-2 py-0.5 rounded-full", STATUS_CLASSES[tone])}>{children}</span>
)

export const Switch: FC<{ checked: boolean; disabled?: boolean; label: string; onChange: () => void }> = ({
    checked,
    disabled,
    label,
    onChange,
}) => (
    <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={onChange}
        className={cn(
            "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50",
            checked ? "bg-emerald-600" : "bg-border"
        )}
    >
        <span
            className={cn(
                "inline-block h-5 w-5 rounded-full bg-white shadow transition-transform",
                checked ? "translate-x-5" : "translate-x-0.5"
            )}
        />
    </button>
)

export const SectionTitle: FC<{ children: ReactNode }> = ({ children }) => (
    <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">{children}</h2>
)

export const Field: FC<{ label: string; hint?: ReactNode; children: ReactNode; className?: string }> = ({
    label,
    hint,
    children,
    className,
}) => (
    <label className={cn("block text-sm", className)}>
        <span className="block text-muted-foreground mb-1">{label}</span>
        {children}
        {hint && <span className="block mt-1 text-xs text-muted-foreground">{hint}</span>}
    </label>
)
