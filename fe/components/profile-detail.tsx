"use client"

import { useState } from "react"
import { ChevronDown, ChevronUp, User, MapPin, Calendar, Users as UsersIcon, Heart, Clock } from "lucide-react"

interface ProfileDetailProps {
  profile: any
  onSelect?: (profileId: string) => void
  isSelected?: boolean
}

export default function ProfileDetail({ profile, onSelect, isSelected }: ProfileDetailProps) {
  const [isExpanded, setIsExpanded] = useState(false)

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

  return (
    <div
      className={`rounded-lg border transition-all ${
        isSelected
          ? "border-accent bg-accent/5 shadow-lg shadow-accent/20"
          : "border-border bg-card/50 hover:border-accent/50"
      }`}
    >
      {/* Header - Always Visible */}
      <div className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          {/* Profile Picture Placeholder */}
          <div
            className={`w-16 h-16 rounded-full bg-gradient-to-br ${getGradient(
              profile._id,
            )} flex items-center justify-center flex-shrink-0 shadow-md`}
          >
            <span className="text-white font-bold text-lg">{getInitials(profile._id)}</span>
          </div>

          {/* Basic Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-foreground truncate">
                  {profile.Gender || "User"} {profile._id.slice(0, 8)}
                  {profile.Age && <span className="text-muted-foreground font-normal">, {profile.Age}</span>}
                </h3>
                <p className="text-sm text-muted-foreground">{profile.State || "Location not specified"}</p>
              </div>
              {onSelect && (
                <button
                  onClick={() => onSelect(profile._id)}
                  className={`p-1.5 rounded-full transition-all ${
                    isSelected
                      ? "bg-accent text-accent-foreground"
                      : "bg-muted/50 text-muted-foreground hover:bg-accent/20"
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isSelected ? "fill-current" : ""}`} />
                </button>
              )}
            </div>

            {/* Key Stats */}
            <div className="flex flex-wrap gap-3 mt-2">
              <div className="flex items-center gap-1.5 text-sm">
                <Calendar className="w-3.5 h-3.5 text-accent/60" />
                <span className="text-foreground/80">{profile.Age} years</span>
              </div>
              <div className="flex items-center gap-1.5 text-sm">
                <UsersIcon className="w-3.5 h-3.5 text-accent/60" />
                <span className="text-foreground/80">{profile.Gender}</span>
              </div>
              {profile.State && (
                <div className="flex items-center gap-1.5 text-sm">
                  <MapPin className="w-3.5 h-3.5 text-accent/60" />
                  <span className="text-foreground/80">{profile.State}</span>
                </div>
              )}
            </div>

            {/* Scores */}
            {(profile.behavior_score || profile.personalization_score) && (
              <div className="flex gap-2 mt-2">
                {profile.behavior_score && profile.behavior_score > 1.0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-green-500/10 text-green-500 border border-green-500/20">
                    🎯 {profile.behavior_score.toFixed(2)}x
                  </span>
                )}
                {profile.personalization_score && profile.personalization_score > 1.0 && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-accent/10 text-accent border border-accent/20">
                    +{((profile.personalization_score - 1) * 100).toFixed(0)}%
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Expand/Collapse Button */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-md bg-muted/30 hover:bg-muted/50 text-sm font-medium text-foreground/80 transition-smooth"
        >
          {isExpanded ? (
            <>
              <span>Show Less</span>
              <ChevronUp className="w-4 h-4" />
            </>
          ) : (
            <>
              <span>View Full Profile</span>
              <ChevronDown className="w-4 h-4" />
            </>
          )}
        </button>
      </div>

      {/* Expanded Details */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-border/50 pt-3 animate-fadeIn">
          {/* Additional Details */}
          <div className="grid grid-cols-2 gap-3">
            {profile.Caste && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Caste</p>
                <p className="text-sm font-medium text-foreground">{profile.Caste}</p>
              </div>
            )}
            {profile.Sect && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Sect</p>
                <p className="text-sm font-medium text-foreground">{profile.Sect}</p>
              </div>
            )}
            {profile.Marital_Status && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Marital Status</p>
                <p className="text-sm font-medium text-foreground">{profile.Marital_Status}</p>
              </div>
            )}
          </div>

          {/* Content/Description */}
          {profile.content && (
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Profile Summary</p>
              <p className="text-sm text-foreground/80 leading-relaxed p-3 rounded-md bg-muted/20 border border-border/50">
                {profile.content}
              </p>
            </div>
          )}

          {/* Profile ID (Full) */}
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Complete Profile ID</p>
            <p className="text-xs font-mono text-foreground/60 break-all p-2 rounded-md bg-muted/20 border border-border/50">
              {profile._id}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
