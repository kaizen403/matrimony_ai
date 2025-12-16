"use client"

import { useEffect, useState, useCallback } from "react"
import { Sparkles, TrendingUp, Loader2, ThumbsUp, ThumbsDown, Sparkle, RefreshCw } from "lucide-react"
import ProfileDetail from "./profile-detail"

interface SuggestionsSidebarProps {
  userId: string | null
  apiUrl: string
  onProfileClick?: (profile: any) => void
  refreshKey?: number
  currentMatches?: any[]
}

export default function SuggestionsSidebar({ userId, apiUrl, onProfileClick, refreshKey, currentMatches = [] }: SuggestionsSidebarProps) {
  const [suggestions, setSuggestions] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [interactedProfiles, setInteractedProfiles] = useState<Set<string>>(() => {
    // Load from localStorage on mount
    if (typeof window !== 'undefined' && userId) {
      const stored = localStorage.getItem(`matriAI_interacted_${userId}`)
      if (stored) {
        try {
          return new Set(JSON.parse(stored))
        } catch {
          return new Set()
        }
      }
    }
    return new Set()
  })
  const [lastFetchTime, setLastFetchTime] = useState<number>(0)

  // Save interacted profiles to localStorage whenever it changes
  useEffect(() => {
    if (userId && interactedProfiles.size > 0) {
      localStorage.setItem(`matriAI_interacted_${userId}`, JSON.stringify([...interactedProfiles]))
    }
  }, [interactedProfiles, userId])

  const trackInteraction = async (profileId: string, isInterested: boolean) => {
    if (!userId) return

    try {
      await fetch(`${apiUrl}/analytics/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          viewer_id: userId,
          viewed_profile_id: profileId,
          time_spent_seconds: 1,
          interaction_type: isInterested ? "like" : "dislike",
        }),
      })
      console.log(`[Suggestions] Tracked ${isInterested ? "like" : "dislike"} for:`, profileId)
    } catch (err) {
      console.error("[Suggestions] Failed to track interaction:", err)
    }
  }

  const fetchSuggestions = useCallback(async (force = false) => {
    if (!userId) {
      console.log("[Suggestions] No userId provided")
      return
    }

    // Prevent rapid refetches
    const now = Date.now()
    if (!force && now - lastFetchTime < 2000) {
      console.log("[Suggestions] Skipping fetch (too soon)")
      return
    }

    console.log("[Suggestions] Fetching suggestions for userId:", userId)
    console.log("[Suggestions] Current matches count:", currentMatches.length)
    console.log("[Suggestions] Interacted profiles count:", interactedProfiles.size)
    setLoading(true)
    setError(null)
    
    try {
      // First try to get personalized matches based on user interactions
      let url = `${apiUrl}/match/advanced?user_id=${userId}&top_k=15`
      console.log("[Suggestions] Fetching from:", url)
      
      let response = await fetch(url)
      let data: any = null
      
      if (response.ok) {
        data = await response.json()
        console.log("[Suggestions] Advanced API returned", data.results?.length || 0, "results")
        console.log("[Suggestions] First result:", data.results?.[0])
      } else {
        // Fallback to regular match endpoint
        console.log("[Suggestions] Advanced failed, trying regular endpoint")
        url = `${apiUrl}/match?top_k=15&query=looking for compatible partner`
        response = await fetch(url)
        
        if (response.ok) {
          data = await response.json()
          console.log("[Suggestions] Regular API returned", data.results?.length || 0, "results")
        }
      }
      
      if (data && data.results && Array.isArray(data.results)) {
        console.log("[Suggestions] Total results before filtering:", data.results.length)
        
        let availableProfiles = [...data.results]
        
        // Only filter out already interacted profiles (let duplicates with main results show)
        if (interactedProfiles.size > 0) {
          const interactedArray = Array.from(interactedProfiles)
          console.log("[Suggestions] Interacted profile IDs:", interactedArray)
          availableProfiles = availableProfiles.filter((p: any) => !interactedProfiles.has(p._id))
          console.log("[Suggestions] After filtering interacted:", availableProfiles.length)
        }
        
        // If we have current matches, try to show different profiles (but not mandatory)
        if (currentMatches.length > 0) {
          const currentMatchIds = new Set(currentMatches.map(m => m._id))
          const differentProfiles = availableProfiles.filter((p: any) => !currentMatchIds.has(p._id))
          
          // Use different profiles if available, otherwise show all
          if (differentProfiles.length > 0) {
            availableProfiles = differentProfiles
            console.log("[Suggestions] Showing different profiles from main results:", availableProfiles.length)
          } else {
            console.log("[Suggestions] No different profiles, showing all available")
          }
        }
        
        // Take up to 5 suggestions
        const newSuggestions = availableProfiles.slice(0, 5)
        console.log("[Suggestions] Final suggestions count:", newSuggestions.length)
        if (newSuggestions.length > 0) {
          console.log("[Suggestions] Suggestion IDs:", newSuggestions.map(s => s._id))
        }
        
        setSuggestions(newSuggestions)
        setLastFetchTime(now)
        
        if (newSuggestions.length === 0 && data.results.length > 0) {
          setError("All profiles reviewed. Click refresh for more!")
        } else if (newSuggestions.length === 0) {
          setError("No suggestions available. Try searching first.")
        }
      } else {
        console.error("[Suggestions] Invalid data structure:", data)
        throw new Error("No results from API")
      }
    } catch (err) {
      console.error("[Suggestions] Fetch error:", err)
      setError("Unable to load suggestions")
    } finally {
      setLoading(false)
    }
  }, [userId, apiUrl, currentMatches, interactedProfiles, lastFetchTime])

  useEffect(() => {
    console.log("[Suggestions] useEffect triggered, refreshKey:", refreshKey)
    fetchSuggestions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, apiUrl, refreshKey])

  const handleInterested = async (profile: any) => {
    console.log("[Suggestions] User interested in:", profile._id)
    
    // Track as like
    await trackInteraction(profile._id, true)
    
    // Mark as interacted
    setInteractedProfiles(prev => new Set(prev).add(profile._id))
    
    // Remove from suggestions
    setSuggestions(prev => prev.filter(p => p._id !== profile._id))
    
    // Fetch new suggestions after a short delay
    setTimeout(() => fetchSuggestions(true), 500)
  }

  const handleNotInterested = async (profile: any) => {
    console.log("[Suggestions] User not interested in:", profile._id)
    
    // Track as dislike
    await trackInteraction(profile._id, false)
    
    // Mark as interacted
    setInteractedProfiles(prev => new Set(prev).add(profile._id))
    
    // Remove from suggestions
    setSuggestions(prev => prev.filter(p => p._id !== profile._id))
    
    // Fetch new suggestions after a short delay
    setTimeout(() => fetchSuggestions(true), 500)
  }

  const handleRefresh = () => {
    console.log("[Suggestions] Manual refresh requested")
    fetchSuggestions(true)
  }

  if (!userId) {
    return (
      <aside className="w-80 border-l border-border bg-card/50 overflow-y-auto">
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-accent" />
            <h3 className="text-sm font-semibold">Smart Suggestions</h3>
          </div>
          <p className="text-xs text-muted-foreground">
            Enter your User ID in the search form to get personalized profile suggestions
          </p>
        </div>
      </aside>
    )
  }

  return (
    <aside className="w-80 border-l border-border bg-card/50 overflow-y-auto">
      {/* Header */}
      <div className="p-4 space-y-3 sticky top-0 bg-card/95 backdrop-blur-sm border-b border-border/50 z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkle className="w-4 h-4 text-accent" />
            <h3 className="text-sm font-semibold">Smart Suggestions</h3>
          </div>
          <button
            onClick={handleRefresh}
            disabled={loading}
            className="p-1.5 rounded-md hover:bg-accent/10 transition-smooth disabled:opacity-50"
            title="Refresh suggestions"
          >
            <RefreshCw className={`w-4 h-4 text-accent ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
        <p className="text-[10px] text-muted-foreground">
          Based on your interactions • {interactedProfiles.size} reviewed
        </p>
      </div>

      {/* Content */}
      <div className="p-3 space-y-3">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Loader2 className="w-8 h-8 text-accent animate-spin" />
            <p className="text-xs text-muted-foreground">Finding suggestions...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <TrendingUp className="w-8 h-8 text-muted-foreground/50" />
            <div className="text-center space-y-2 px-4">
              <p className="text-xs font-medium text-muted-foreground">
                No new suggestions
              </p>
              <p className="text-[10px] text-muted-foreground/70">
                {error}
              </p>
              <button
                onClick={handleRefresh}
                className="mt-2 px-3 py-1.5 rounded-md bg-accent/10 hover:bg-accent/20 text-accent text-xs font-medium transition-smooth"
              >
                Refresh
              </button>
            </div>
          </div>
        ) : suggestions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Sparkles className="w-8 h-8 text-muted-foreground/50" />
            <div className="text-center space-y-2 px-4">
              <p className="text-xs text-muted-foreground">
                No more suggestions
              </p>
              <button
                onClick={handleRefresh}
                className="mt-2 px-3 py-1.5 rounded-md bg-accent/10 hover:bg-accent/20 text-accent text-xs font-medium transition-smooth"
              >
                Load More
              </button>
            </div>
          </div>
        ) : (
          suggestions.map((profile) => (
            <div key={profile._id} className="space-y-2">
              {/* Profile Card */}
              <div
                onClick={() => onProfileClick && onProfileClick(profile)}
                className="cursor-pointer transition-smooth hover:scale-[1.01]"
              >
                <ProfileDetail profile={profile} />
              </div>
              
              {/* Action Buttons */}
              <div className="flex gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleNotInterested(profile)
                  }}
                  className="flex-1 py-2 px-3 rounded-md bg-muted hover:bg-destructive/10 hover:text-destructive text-muted-foreground text-xs font-medium transition-smooth flex items-center justify-center gap-1.5"
                >
                  <ThumbsDown className="w-3.5 h-3.5" />
                  Not Interested
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleInterested(profile)
                  }}
                  className="flex-1 py-2 px-3 rounded-md bg-accent hover:bg-accent/90 text-accent-foreground text-xs font-medium transition-smooth flex items-center justify-center gap-1.5"
                >
                  <ThumbsUp className="w-3.5 h-3.5" />
                  Interested
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  )
}
