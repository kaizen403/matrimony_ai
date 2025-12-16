"use client"

import { useEffect, useState } from "react"
import { TrendingUp, Eye, Clock, Target } from "lucide-react"

interface AnalyticsPanelProps {
  userId: string
  apiUrl: string
}

interface AnalyticsData {
  total_views: number
  avg_time_spent: number
  top_viewed_profiles: Array<{ profile_id: string; count: number }>
  recent_views: Array<any>
}

export default function AnalyticsPanel({ userId, apiUrl }: AnalyticsPanelProps) {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const response = await fetch(`${apiUrl}/analytics/user/${userId}`)
        if (response.ok) {
          const data = await response.json()
          setAnalytics(data)
        }
      } catch (err) {
        console.error("[Analytics] Failed to fetch user analytics:", err)
      } finally {
        setLoading(false)
      }
    }

    if (userId) {
      fetchAnalytics()
    }
  }, [userId, apiUrl])

  if (loading || !analytics) return null

  return (
    <div className="p-4 rounded-lg border border-accent/20 bg-accent/5 space-y-3">
      <div className="flex items-center gap-2">
        <TrendingUp className="w-4 h-4 text-accent" />
        <h3 className="text-sm font-semibold">Your Activity Insights</h3>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 rounded-md bg-card/50 border border-border/50">
          <div className="flex items-center gap-2 mb-1">
            <Eye className="w-3.5 h-3.5 text-accent/60" />
            <span className="text-xs text-muted-foreground">Total Views</span>
          </div>
          <p className="text-lg font-bold text-foreground">{analytics.total_views}</p>
        </div>

        <div className="p-3 rounded-md bg-card/50 border border-border/50">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="w-3.5 h-3.5 text-accent/60" />
            <span className="text-xs text-muted-foreground">Avg Time</span>
          </div>
          <p className="text-lg font-bold text-foreground">{analytics.avg_time_spent}s</p>
        </div>

        <div className="p-3 rounded-md bg-card/50 border border-border/50">
          <div className="flex items-center gap-2 mb-1">
            <Target className="w-3.5 h-3.5 text-accent/60" />
            <span className="text-xs text-muted-foreground">Engaged</span>
          </div>
          <p className="text-lg font-bold text-foreground">
            {analytics.top_viewed_profiles.filter((p) => p.count > 1).length}
          </p>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        💡 Your browsing patterns help us find better matches tailored to your preferences
      </p>
    </div>
  )
}
