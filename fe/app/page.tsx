"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Heart, Settings, User, Loader2, RefreshCw, LogOut } from "lucide-react"
import SwipeCard from "@/components/swipe-card"
import ProfileModal from "@/components/profile-modal"
import { useStore } from "@/lib/store"

const API_BASE_URL = "http://localhost:8000"

interface Profile {
  _id: string
  Name?: string
  Age: number
  Gender: string
  Caste?: string
  Sect?: string
  Religion?: string
  State?: string
  City?: string
  Education?: string
  Occupation?: string
  Marital_Status?: string
  About?: string
  Partner_Preference?: string
  similarity?: number
  matchPercentage?: number
}

export default function Home() {
  const router = useRouter()
  const {
    isOnboarded,
    user,
    likedProfiles,
    viewedProfiles,
    addLikedProfile,
    addDislikedProfile,
    searchPreferences,
    clearViewedProfiles,
    resetStore,
  } = useStore()

  const [profiles, setProfiles] = useState<Profile[]>([])
  const [matchedProfiles, setMatchedProfiles] = useState<Profile[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [isAnimating, setIsAnimating] = useState<"left" | "right" | null>(null)
  const [selectedProfile, setSelectedProfile] = useState<Profile | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<"discover" | "matches">("discover")

  const userId = user?.id || (typeof window !== 'undefined' ? localStorage.getItem('matriAI_user_id') : null)

  // Check onboarding status
  useEffect(() => {
    if (!isOnboarded && !userId) {
      router.push("/onboarding")
      return
    }

    if (userId) {
      fetchProfiles()
    }
  }, [isOnboarded, userId, router])

  const fetchProfiles = async () => {
    if (!userId) return

    setLoading(true)
    try {
      // Build query params with user's saved preferences
      const params = new URLSearchParams()
      params.append("user_id", userId)
      params.append("top_k", "100") // Get all matching candidates

      // Add saved search preferences as filters
      if (searchPreferences.minAge) params.append("min_age", searchPreferences.minAge.toString())
      if (searchPreferences.maxAge) params.append("max_age", searchPreferences.maxAge.toString())
      if (searchPreferences.caste) params.append("caste", searchPreferences.caste)
      if (searchPreferences.religion) params.append("religion", searchPreferences.religion)
      // Multi-state support - pass as comma-separated
      if (searchPreferences.states && searchPreferences.states.length > 0) {
        params.append("states", searchPreferences.states.join(","))
      }
      if (searchPreferences.maritalStatus) params.append("marital_status", searchPreferences.maritalStatus)
      if (searchPreferences.diet) params.append("diet", searchPreferences.diet)
      if (searchPreferences.minHeight) params.append("min_height", searchPreferences.minHeight.toString())
      if (searchPreferences.maxHeight) params.append("max_height", searchPreferences.maxHeight.toString())

      console.log("[Dashboard] Fetching with filters:", params.toString())

      // Use basic match with filters (more reliable than advanced which may fail)
      const response = await fetch(
        `${API_BASE_URL}/match?${params.toString()}`
      )

      if (!response.ok) {
        console.error("[Dashboard] Match failed:", response.status)
        // Fallback to basic match without filters
        const fallbackResponse = await fetch(
          `${API_BASE_URL}/match?top_k=100`
        )
        if (fallbackResponse.ok) {
          const data = await fallbackResponse.json()
          const newProfiles = (data.results || []).filter(
            (p: Profile) => !viewedProfiles.includes(p._id)
          )
          setProfiles(newProfiles)
        }
      } else {
        const data = await response.json()
        console.log("[Dashboard] Got", data.results?.length, "profiles, candidates:", data.candidates)
        // Filter out already viewed profiles
        const newProfiles = (data.results || []).filter(
          (p: Profile) => !viewedProfiles.includes(p._id)
        )
        setProfiles(newProfiles)
      }
    } catch (error) {
      console.error("Failed to fetch profiles:", error)
    } finally {
      setLoading(false)
    }
  }

  // Fetch liked profiles with match percentages
  const fetchMatchedProfiles = async () => {
    if (!userId || likedProfiles.length === 0) {
      setMatchedProfiles([])
      return
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/match/likes/${userId}?likedProfileIds=${likedProfiles.join(",")}`
      )
      if (response.ok) {
        const data = await response.json()
        setMatchedProfiles(data.matches || [])
      }
    } catch (error) {
      console.error("Failed to fetch matched profiles:", error)
    }
  }

  // Fetch matches when switching to matches tab
  useEffect(() => {
    if (activeTab === "matches") {
      fetchMatchedProfiles()
    }
  }, [activeTab, likedProfiles])

  const trackInteraction = async (profileId: string, type: "like" | "dislike" | "view") => {
    if (!userId) return

    try {
      await fetch(`${API_BASE_URL}/analytics/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          viewer_id: userId,
          viewed_profile_id: profileId,
          interaction_type: type,
          time_spent_seconds: type === "view" ? 3 : 1,
        }),
      })
    } catch (error) {
      console.error("Failed to track interaction:", error)
    }
  }

  const handleLike = useCallback(() => {
    const currentProfile = profiles[currentIndex]
    if (!currentProfile) return

    setIsAnimating("right")
    addLikedProfile(currentProfile._id)
    trackInteraction(currentProfile._id, "like")

    setTimeout(() => {
      setIsAnimating(null)
      setCurrentIndex(prev => prev + 1)
    }, 400)
  }, [currentIndex, profiles, addLikedProfile])

  const handleDislike = useCallback(() => {
    const currentProfile = profiles[currentIndex]
    if (!currentProfile) return

    setIsAnimating("left")
    addDislikedProfile(currentProfile._id)
    trackInteraction(currentProfile._id, "dislike")

    setTimeout(() => {
      setIsAnimating(null)
      setCurrentIndex(prev => prev + 1)
    }, 400)
  }, [currentIndex, profiles, addDislikedProfile])

  const handleViewDetails = () => {
    const currentProfile = profiles[currentIndex]
    if (currentProfile) {
      setSelectedProfile(currentProfile)
      setIsModalOpen(true)
      trackInteraction(currentProfile._id, "view")
    }
  }

  const handleRefresh = () => {
    clearViewedProfiles() // Clear history so all profiles show again
    setCurrentIndex(0)
    fetchProfiles()
  }

  const currentProfile = profiles[currentIndex]
  const hasMoreProfiles = currentIndex < profiles.length

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        handleDislike()
      } else if (e.key === "ArrowRight") {
        handleLike()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [handleLike, handleDislike])

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary flex items-center justify-center">
            <Heart className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold">MatriAI</span>
        </div>

        <div className="flex items-center gap-4">
          {/* Stats */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Heart className="w-4 h-4 text-primary" />
              {likedProfiles.length} likes
            </span>
            <span>{viewedProfiles.length} viewed</span>
          </div>

          {/* Settings */}
          <button
            onClick={() => router.push("/onboarding")}
            className="p-2 hover:bg-muted transition-smooth"
            title="Edit Preferences"
          >
            <Settings className="w-5 h-5" />
          </button>

          {/* Profile */}
          <button className="p-2 hover:bg-muted transition-smooth" title="My Profile">
            <User className="w-5 h-5" />
          </button>

          {/* Logout */}
          <button
            onClick={() => {
              resetStore()
              localStorage.removeItem('matriAI_user_id')
              localStorage.removeItem('matriAI-store')
              router.push("/onboarding")
            }}
            className="p-2 hover:bg-destructive/10 text-destructive transition-smooth"
            title="Logout & Clear Data"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Tab Navigation */}
      <div className="flex border-b border-border">
        <button
          onClick={() => setActiveTab("discover")}
          className={`flex-1 py-3 px-6 text-sm font-medium transition-colors ${activeTab === "discover"
            ? "text-primary border-b-2 border-primary"
            : "text-muted-foreground hover:text-foreground"
            }`}
        >
          🔍 Discover
        </button>
        <button
          onClick={() => setActiveTab("matches")}
          className={`flex-1 py-3 px-6 text-sm font-medium transition-colors ${activeTab === "matches"
            ? "text-primary border-b-2 border-primary"
            : "text-muted-foreground hover:text-foreground"
            }`}
        >
          💕 Your Matches ({likedProfiles.length})
        </button>
      </div>

      {/* Main Content */}
      {activeTab === "discover" ? (
        <main className="flex-1 flex items-center justify-center p-8">
          {loading ? (
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="w-12 h-12 text-primary animate-spin" />
              <p className="text-muted-foreground">Finding your matches...</p>
            </div>
          ) : !hasMoreProfiles ? (
            <div className="text-center space-y-6">
              <div className="w-24 h-24 mx-auto bg-muted flex items-center justify-center text-5xl">
                🎉
              </div>
              <div>
                <h2 className="text-2xl font-bold mb-2">You've seen all profiles!</h2>
                <p className="text-muted-foreground mb-6">
                  Check back later for new matches, or refresh to see more.
                </p>
                <button
                  onClick={handleRefresh}
                  className="btn-primary inline-flex items-center gap-2"
                >
                  <RefreshCw className="w-5 h-5" />
                  Refresh Profiles
                </button>
              </div>
            </div>
          ) : currentProfile ? (
            <SwipeCard
              profile={currentProfile}
              onLike={handleLike}
              onDislike={handleDislike}
              onViewDetails={handleViewDetails}
              isAnimating={isAnimating}
            />
          ) : null}
        </main>
      ) : (
        /* Your Matches Tab */
        <main className="flex-1 overflow-auto p-6">
          {matchedProfiles.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-24 h-24 mx-auto bg-muted rounded-full flex items-center justify-center text-5xl mb-4">
                💝
              </div>
              <h2 className="text-xl font-bold mb-2">No matches yet</h2>
              <p className="text-muted-foreground mb-6">
                Start swiping to find your matches!
              </p>
              <button
                onClick={() => setActiveTab("discover")}
                className="btn-primary"
              >
                Start Discovering
              </button>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto">
              <h2 className="text-xl font-bold mb-4">Your Matches ({matchedProfiles.length})</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {matchedProfiles.map((profile) => (
                  <div
                    key={profile._id}
                    className="bg-card border border-border p-4 hover:shadow-lg transition-shadow cursor-pointer"
                    onClick={() => {
                      setSelectedProfile(profile)
                      setIsModalOpen(true)
                    }}
                  >
                    {/* Match Badge */}
                    <div className="flex justify-between items-start mb-3">
                      <div className="text-4xl">
                        {profile.Gender === "Male" ? "👨" : "👩"}
                      </div>
                      <div className="bg-primary text-primary-foreground px-3 py-1 text-sm font-bold">
                        {profile.matchPercentage}% Match
                      </div>
                    </div>

                    {/* Name & Age */}
                    <h3 className="font-bold text-lg">
                      {profile.Name || "Profile"}, {profile.Age}
                    </h3>

                    {/* Details */}
                    <div className="text-sm text-muted-foreground mt-2 space-y-1">
                      {profile.Religion && profile.Caste && (
                        <p>{profile.Religion} • {profile.Caste}</p>
                      )}
                      {profile.State && (
                        <p>📍 {profile.State}</p>
                      )}
                      {profile.Education && (
                        <p>🎓 {profile.Education}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      )}

      {/* Keyboard Hint */}
      {activeTab === "discover" && hasMoreProfiles && !loading && (
        <div className="text-center py-4 text-sm text-muted-foreground">
          Tip: Use ← and → arrow keys to swipe
        </div>
      )}

      {/* Profile Modal */}
      <ProfileModal
        profile={selectedProfile}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  )
}
