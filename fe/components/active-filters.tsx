"use client"

import { X } from "lucide-react"

interface ActiveFilter {
  key: string
  label: string
  value: string | number | boolean
}

interface ActiveFiltersProps {
  filters: ActiveFilter[]
  onRemove: (key: string) => void
}

export default function ActiveFilters({ filters, onRemove }: ActiveFiltersProps) {
  if (filters.length === 0) return null

  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((filter) => (
        <div
          key={filter.key}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent/10 border border-accent/20 text-sm group hover:bg-accent/15 transition-smooth"
        >
          <span className="text-xs font-medium text-foreground/80">
            {filter.label}: <span className="text-accent">{filter.value}</span>
          </span>
          <button
            onClick={() => onRemove(filter.key)}
            className="w-4 h-4 rounded-full bg-accent/20 hover:bg-accent/30 flex items-center justify-center transition-smooth"
          >
            <X className="w-3 h-3 text-accent" />
          </button>
        </div>
      ))}
    </div>
  )
}
