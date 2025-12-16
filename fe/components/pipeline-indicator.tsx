"use client"

import { Zap, Filter, Brain, Target } from "lucide-react"

interface PipelineIndicatorProps {
  stageTimes?: {
    stage1_clustering_ms?: number
    stage2_rag_ms?: number
    stage3_behavior_ms?: number
  }
  userCluster?: number
  clusterSize?: number
  behaviorDataPoints?: number
}

export default function PipelineIndicator({
  stageTimes,
  userCluster,
  clusterSize,
  behaviorDataPoints,
}: PipelineIndicatorProps) {
  if (!stageTimes) return null

  const stages = [
    {
      icon: Filter,
      name: "Clustering",
      time: stageTimes.stage1_clustering_ms,
      description: `Filtered to cluster ${userCluster} (${clusterSize} users)`,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
      borderColor: "border-blue-500/30",
    },
    {
      icon: Brain,
      name: "RAG Search",
      time: stageTimes.stage2_rag_ms,
      description: "Semantic similarity ranking",
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
      borderColor: "border-purple-500/30",
    },
    {
      icon: Target,
      name: "Behavior Filter",
      time: stageTimes.stage3_behavior_ms,
      description: `Using ${behaviorDataPoints} interactions`,
      color: "text-green-500",
      bgColor: "bg-green-500/10",
      borderColor: "border-green-500/30",
    },
  ]

  return (
    <div className="p-4 rounded-lg border border-accent/20 bg-gradient-to-r from-accent/5 to-accent/10 space-y-3">
      <div className="flex items-center gap-2">
        <Zap className="w-4 h-4 text-accent" />
        <h3 className="text-sm font-semibold text-foreground">Advanced 3-Stage Matching Pipeline</h3>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {stages.map((stage, idx) => {
          const Icon = stage.icon
          return (
            <div
              key={idx}
              className={`p-3 rounded-lg border ${stage.borderColor} ${stage.bgColor} space-y-2 transition-smooth hover:scale-105`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 ${stage.color}`} />
                  <span className="text-xs font-semibold text-foreground">{stage.name}</span>
                </div>
                <span className="text-xs font-mono text-muted-foreground">{stage.time}ms</span>
              </div>
              <p className="text-[10px] text-muted-foreground leading-tight">{stage.description}</p>
            </div>
          )
        })}
      </div>

      <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground pt-2 border-t border-border/50">
        <span>Total Pipeline Time:</span>
        <span className="font-mono font-semibold text-accent">
          {((stageTimes.stage1_clustering_ms || 0) +
            (stageTimes.stage2_rag_ms || 0) +
            (stageTimes.stage3_behavior_ms || 0)).toFixed(0)}
          ms
        </span>
      </div>
    </div>
  )
}
