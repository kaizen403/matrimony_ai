"use client"

import { X, Heart, MapPin, Calendar, Users, Award } from "lucide-react"

interface ProfileModalProps {
  profile: any | null
  isOpen: boolean
  onClose: () => void
}

export default function ProfileModal({ profile, isOpen, onClose }: ProfileModalProps) {
  if (!isOpen || !profile) return null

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

  const getProfileName = (profile: any) => {
    const id = profile._id.slice(0, 8)
    const gender = profile.Gender || "User"
    const age = profile.Age || ""
    return `${gender} ${id}${age ? `, ${age}` : ""}`
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-card rounded-xl border border-border shadow-2xl animate-fadeInUp">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-muted/50 hover:bg-muted transition-smooth"
        >
          <X className="w-5 h-5 text-foreground" />
        </button>

        {/* Header */}
        <div className="relative p-6 pb-20 bg-gradient-to-br from-accent/10 to-accent/5 border-b border-border">
          <div className="flex flex-col items-center gap-4">
            {/* Profile Picture */}
            <div
              className={`w-24 h-24 rounded-full bg-gradient-to-br ${getGradient(
                profile._id,
              )} flex items-center justify-center shadow-xl`}
            >
              <span className="text-white font-bold text-3xl">{getInitials(profile._id)}</span>
            </div>

            {/* Name & Basic Info */}
            <div className="text-center">
              <h2 className="text-2xl font-bold text-foreground">{getProfileName(profile)}</h2>
              <p className="text-sm text-muted-foreground mt-1">Profile ID: {profile._id.slice(0, 16)}...</p>
            </div>

            {/* Scores */}
            <div className="flex gap-2">
              {profile.behavior_score && profile.behavior_score > 1.0 && (
                <div className="px-3 py-1.5 rounded-full bg-green-500/10 text-green-500 border border-green-500/20 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span className="text-sm font-semibold">{profile.behavior_score.toFixed(2)}x Match</span>
                </div>
              )}
              {profile.personalization_score && profile.personalization_score > 1.0 && (
                <div className="px-3 py-1.5 rounded-full bg-accent/10 text-accent border border-accent/20 flex items-center gap-1.5">
                  <Heart className="w-4 h-4" />
                  <span className="text-sm font-semibold">
                    +{((profile.personalization_score - 1) * 100).toFixed(0)}% Boost
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Key Details */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/50">
              <Calendar className="w-5 h-5 text-accent" />
              <div>
                <p className="text-xs text-muted-foreground">Age</p>
                <p className="text-sm font-semibold text-foreground">{profile.Age} years</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/50">
              <Users className="w-5 h-5 text-accent" />
              <div>
                <p className="text-xs text-muted-foreground">Gender</p>
                <p className="text-sm font-semibold text-foreground">{profile.Gender}</p>
              </div>
            </div>

            {profile.State && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/50 col-span-2">
                <MapPin className="w-5 h-5 text-accent" />
                <div>
                  <p className="text-xs text-muted-foreground">Location</p>
                  <p className="text-sm font-semibold text-foreground">{profile.State}</p>
                </div>
              </div>
            )}
          </div>

          {/* Additional Details */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">Profile Details</h3>

            {profile.Caste && (
              <div className="flex justify-between items-center p-3 rounded-lg bg-muted/20">
                <span className="text-sm text-muted-foreground">Caste</span>
                <span className="text-sm font-medium text-foreground">{profile.Caste}</span>
              </div>
            )}

            {profile.Sect && (
              <div className="flex justify-between items-center p-3 rounded-lg bg-muted/20">
                <span className="text-sm text-muted-foreground">Sect</span>
                <span className="text-sm font-medium text-foreground">{profile.Sect}</span>
              </div>
            )}

            {profile.Marital_Status && (
              <div className="flex justify-between items-center p-3 rounded-lg bg-muted/20">
                <span className="text-sm text-muted-foreground">Marital Status</span>
                <span className="text-sm font-medium text-foreground">{profile.Marital_Status}</span>
              </div>
            )}
          </div>

          {/* Profile Summary */}
          {profile.content && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground border-b border-border pb-2">About</h3>
              <p className="text-sm text-foreground/80 leading-relaxed p-4 rounded-lg bg-muted/20 border border-border/50">
                {profile.content}
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4">
            <button className="flex-1 py-3 px-4 rounded-lg bg-accent hover:bg-accent/90 text-accent-foreground font-medium transition-smooth flex items-center justify-center gap-2">
              <Heart className="w-4 h-4" />
              Interested
            </button>
            <button
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-lg bg-muted hover:bg-muted/80 text-foreground font-medium transition-smooth"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
