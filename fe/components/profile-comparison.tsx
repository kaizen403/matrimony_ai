"use client"

import { User, TrendingUp, Target } from "lucide-react"

interface ProfileComparisonProps {
  profiles: any[]
  selectedIds: string[]
}

export default function ProfileComparison({ profiles, selectedIds }: ProfileComparisonProps) {
  const selectedProfiles = profiles.filter((p) => selectedIds.includes(p._id))

  if (selectedProfiles.length === 0) return null

  const getInitials = (id: string) => {
    return id.slice(0, 2).toUpperCase()
  }

  const getGradient = (id: string) => {
    const colors = [
      "from-blue-400 to-blue-600",
      "from-purple-400 to-purple-600",
      "from-pink-400 to-pink-600",
      "from-green-400 to-green-600",
      "from-yellow-400 to-yellow-600",
      "from-red-400 to-red-600",
      "from-indigo-400 to-indigo-600",
      "from-teal-400 to-teal-600",
    ]
    const index = parseInt(id.slice(-2), 16) % colors.length
    return colors[index]
  }

  const compareAttributes = () => {
    const attributes = ["Age", "Gender", "Caste", "Sect", "State", "Marital_Status"]
    const comparison: any = {}

    attributes.forEach((attr) => {
      comparison[attr] = selectedProfiles.map((p) => p[attr] || "N/A")
    })

    return comparison
  }

  const comparison = compareAttributes()

  return (
    <div className="p-4 rounded-lg border border-accent/20 bg-gradient-to-br from-accent/5 to-accent/10 space-y-4">
      <div className="flex items-center gap-2">
        <Target className="w-4 h-4 text-accent" />
        <h3 className="text-sm font-semibold text-foreground">Profile Comparison</h3>
        <span className="text-xs text-muted-foreground">({selectedProfiles.length} profiles)</span>
      </div>

      {/* Profile Headers */}
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${selectedProfiles.length}, 1fr)` }}>
        {selectedProfiles.map((profile) => (
          <div key={profile._id} className="flex flex-col items-center gap-2 p-3 rounded-lg bg-card border border-border">
            <div
              className={`w-12 h-12 rounded-full bg-gradient-to-br ${getGradient(
                profile._id,
              )} flex items-center justify-center shadow-md`}
            >
              <span className="text-white font-bold text-sm">{getInitials(profile._id)}</span>
            </div>
            <p className="text-xs font-medium text-foreground truncate w-full text-center">
              {profile._id.slice(0, 8)}...
            </p>
            {profile.behavior_score && profile.behavior_score > 1.0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-green-500/10 text-green-500 border border-green-500/20">
                {profile.behavior_score.toFixed(2)}x
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Comparison Table */}
      <div className="space-y-2">
        {Object.entries(comparison).map(([attribute, values]: [string, any]) => (
          <div
            key={attribute}
            className="grid gap-3 p-2 rounded-md bg-card/50 border border-border/30"
            style={{ gridTemplateColumns: `120px repeat(${selectedProfiles.length}, 1fr)` }}
          >
            <div className="flex items-center">
              <span className="text-xs font-semibold text-muted-foreground">{attribute.replace("_", " ")}</span>
            </div>
            {values.map((value: any, idx: number) => {
              // Check if all values are the same
              const allSame = values.every((v: any) => v === values[0])
              return (
                <div
                  key={idx}
                  className={`flex items-center justify-center p-2 rounded text-xs font-medium transition-smooth ${
                    allSame && value !== "N/A"
                      ? "bg-green-500/10 text-green-600 border border-green-500/20"
                      : "bg-muted/30 text-foreground/80"
                  }`}
                >
                  {value}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      {/* Similarity Score */}
      <div className="flex items-center justify-center gap-2 p-3 rounded-lg bg-accent/10 border border-accent/20">
        <TrendingUp className="w-4 h-4 text-accent" />
        <span className="text-sm font-medium text-accent">
          {(() => {
            const totalAttributes = Object.keys(comparison).length
            const matchingAttributes = Object.values(comparison).filter((values: any) =>
              values.every((v: any) => v === values[0] && v !== "N/A"),
            ).length
            const percentage = ((matchingAttributes / totalAttributes) * 100).toFixed(0)
            return `${percentage}% Attribute Match`
          })()}
        </span>
      </div>
    </div>
  )
}
