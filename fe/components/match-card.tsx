"use client"

import { Heart, MapPin, Calendar, Users } from "lucide-react"

interface Match {
  _id: string
  Age: number
  Gender: string
  Caste?: string
  Sect?: string
  State?: string
  Marital_Status?: string
  content?: string
  personalization_score?: number
  behavior_score?: number
}

interface MatchCardProps {
  match: Match
  rank: number
  isTop?: boolean
  onView?: (profileId: string) => void
  onLeave?: (profileId: string) => void
}

export default function MatchCard({ match, rank, isTop, onView, onLeave }: MatchCardProps) {
  const handleMouseEnter = () => {
    if (onView) onView(match._id)
  }

  const handleMouseLeave = () => {
    if (onLeave) onLeave(match._id)
  }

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
      className={`group relative rounded-lg border transition-smooth overflow-hidden ${
        isTop
          ? "border-accent/50 bg-card shadow-lg shadow-accent/10 hover:shadow-xl hover:shadow-accent/20"
          : "border-border bg-card/50 hover:bg-card hover:border-accent/30"
      }`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Rank Badge */}
      <div className="absolute top-3 right-3 z-10 flex flex-col gap-1 items-end">
        <div
          className={`px-3 py-1 rounded-full text-xs font-semibold transition-smooth ${
            isTop
              ? "bg-accent/20 text-accent border border-accent/30"
              : "bg-muted/50 text-muted-foreground border border-border"
          }`}
        >
          #{rank} Match
        </div>
        {match.personalization_score && match.personalization_score > 1.0 && (
          <div className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-accent/10 text-accent border border-accent/20">
            +{((match.personalization_score - 1) * 100).toFixed(0)}% boost
          </div>
        )}
        {match.behavior_score && match.behavior_score > 1.0 && (
          <div className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-green-500/10 text-green-500 border border-green-500/20">
            🎯 {match.behavior_score.toFixed(2)}x match
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5 space-y-4">
        {/* Header with Profile Picture */}
        <div className="flex items-start gap-3">
          {/* Profile Picture Placeholder */}
          <div
            className={`w-14 h-14 rounded-full bg-gradient-to-br ${getGradient(
              match._id,
            )} flex items-center justify-center flex-shrink-0 shadow-md`}
          >
            <span className="text-white font-bold text-base">{getInitials(match._id)}</span>
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold text-foreground">
                  {match.Gender || "User"} {match._id.slice(0, 8)}
                  {match.Age && <span className="text-muted-foreground font-normal">, {match.Age}</span>}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">{match.State || "Location not specified"}</p>
              </div>
              <Heart
                className={`w-5 h-5 transition-smooth ${
                  isTop ? "text-accent fill-accent" : "text-muted-foreground hover:text-accent"
                }`}
              />
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="w-4 h-4 text-accent/60" />
            <span className="text-foreground/80">{match.Age} years</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Users className="w-4 h-4 text-accent/60" />
            <span className="text-foreground/80">{match.Gender}</span>
          </div>
          {match.State && (
            <div className="flex items-center gap-2 text-sm col-span-2">
              <MapPin className="w-4 h-4 text-accent/60" />
              <span className="text-foreground/80">{match.State}</span>
            </div>
          )}
        </div>

        {/* Details */}
        <div className="space-y-2 pt-2 border-t border-border/50">
          {match.Caste && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Caste:</span>
              <span className="text-foreground/80 font-medium">{match.Caste}</span>
            </div>
          )}
          {match.Sect && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Sect:</span>
              <span className="text-foreground/80 font-medium">{match.Sect}</span>
            </div>
          )}
          {match.Marital_Status && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Status:</span>
              <span className="text-foreground/80 font-medium">{match.Marital_Status}</span>
            </div>
          )}
        </div>

        {/* Content Snippet */}
        {match.content && (
          <div className="p-3 rounded-lg bg-muted/20 border border-border/50">
            <p className="text-xs text-muted-foreground line-clamp-2">{match.content}</p>
          </div>
        )}

        {/* View Profile Button */}
        <button className="w-full py-2 px-3 rounded-lg bg-accent/10 hover:bg-accent/20 text-accent font-medium text-sm transition-smooth border border-accent/20 hover:border-accent/40">
          View Profile
        </button>
      </div>
    </div>
  )
}
