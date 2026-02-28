// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Growth Loop Visual Component (Phase 8)
 *
 * Circular diagram showing the 10 Growth Loop stages with post counts.
 */

import { useMemo } from 'react'
import { usePosts, useReferenceData } from '@/hooks/usePosts'

interface StageData {
  stageNumber: number
  name: string
  count: number
  color: string
}

const STAGE_COLORS = [
  'bg-blue-500',    // 1. Storytelling
  'bg-green-500',   // 2. Tactical/Educational
  'bg-purple-500',  // 3. Lead Magnet
  'bg-orange-500',  // 4. Social Proof
  'bg-pink-500',    // 5. Community Building
  'bg-cyan-500',    // 6. Direct Outreach
  'bg-yellow-500',  // 7. Webinar/Event
  'bg-red-500',     // 8. Offer/Launch
  'bg-indigo-500',  // 9. Retargeting
  'bg-teal-500',    // 10. AI Industry News
]

interface GrowthLoopVisualProps {
  onStageClick?: (stageNumber: number) => void
  selectedStage?: number | null
}

export function GrowthLoopVisual({ onStageClick, selectedStage }: GrowthLoopVisualProps) {
  const { posts, loading: postsLoading } = usePosts()
  const { growthLoopStages, loading: stagesLoading } = useReferenceData()

  const stagesWithCounts = useMemo<StageData[]>(() => {
    // Count posts by growth loop stage
    const countsByStage: Record<number, number> = {}
    for (const post of posts) {
      if (post.growth_loop_stage) {
        countsByStage[post.growth_loop_stage] = (countsByStage[post.growth_loop_stage] || 0) + 1
      }
    }

    // Map stages with counts
    return growthLoopStages.map((stage, index) => ({
      stageNumber: stage.stage_number,
      name: stage.stage_name,
      count: countsByStage[stage.stage_number] || 0,
      color: STAGE_COLORS[index % STAGE_COLORS.length],
    }))
  }, [posts, growthLoopStages])

  const totalPosts = useMemo(() => {
    return stagesWithCounts.reduce((sum, stage) => sum + stage.count, 0)
  }, [stagesWithCounts])

  const loading = postsLoading || stagesLoading

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[400px]">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    )
  }

  if (stagesWithCounts.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No growth loop stages configured.
      </div>
    )
  }

  // Calculate positions for circular layout
  const centerX = 200
  const centerY = 200
  const radius = 150
  const angleStep = (2 * Math.PI) / stagesWithCounts.length
  const startAngle = -Math.PI / 2 // Start from top

  return (
    <div className="relative">
      {/* SVG Circle Diagram */}
      <svg viewBox="0 0 400 400" className="w-full max-w-[400px] mx-auto">
        {/* Center circle with total */}
        <circle
          cx={centerX}
          cy={centerY}
          r={50}
          className="fill-gray-100 stroke-gray-200"
          strokeWidth={2}
        />
        <text
          x={centerX}
          y={centerY - 8}
          textAnchor="middle"
          className="fill-gray-900 text-2xl font-bold"
        >
          {totalPosts}
        </text>
        <text
          x={centerX}
          y={centerY + 12}
          textAnchor="middle"
          className="fill-gray-500 text-xs"
        >
          Total Posts
        </text>

        {/* Connecting lines */}
        {stagesWithCounts.map((_, index) => {
          const angle = startAngle + index * angleStep
          const x = centerX + radius * Math.cos(angle)
          const y = centerY + radius * Math.sin(angle)
          return (
            <line
              key={`line-${index}`}
              x1={centerX + 50 * Math.cos(angle)}
              y1={centerY + 50 * Math.sin(angle)}
              x2={x - 20 * Math.cos(angle)}
              y2={y - 20 * Math.sin(angle)}
              className="stroke-gray-200"
              strokeWidth={1}
              strokeDasharray="4 2"
            />
          )
        })}

        {/* Stage nodes */}
        {stagesWithCounts.map((stage, index) => {
          const angle = startAngle + index * angleStep
          const x = centerX + radius * Math.cos(angle)
          const y = centerY + radius * Math.sin(angle)
          const isSelected = selectedStage === stage.stageNumber

          return (
            <g
              key={stage.stageNumber}
              onClick={() => onStageClick?.(stage.stageNumber)}
              className="cursor-pointer"
            >
              {/* Node circle */}
              <circle
                cx={x}
                cy={y}
                r={isSelected ? 28 : 24}
                className={`${stage.color} transition-all duration-200 ${
                  isSelected ? 'opacity-100' : 'opacity-80 hover:opacity-100'
                }`}
                stroke={isSelected ? '#1f2937' : 'white'}
                strokeWidth={isSelected ? 3 : 2}
              />
              {/* Stage number */}
              <text
                x={x}
                y={y + 5}
                textAnchor="middle"
                className="fill-white text-sm font-bold pointer-events-none"
              >
                {stage.stageNumber}
              </text>
              {/* Count badge */}
              {stage.count > 0 && (
                <>
                  <circle
                    cx={x + 18}
                    cy={y - 18}
                    r={10}
                    className="fill-gray-900"
                  />
                  <text
                    x={x + 18}
                    y={y - 14}
                    textAnchor="middle"
                    className="fill-white text-xs font-medium pointer-events-none"
                  >
                    {stage.count}
                  </text>
                </>
              )}
            </g>
          )
        })}
      </svg>

      {/* Legend */}
      <div className="mt-6 grid grid-cols-2 gap-2 text-xs">
        {stagesWithCounts.map(stage => (
          <button
            key={stage.stageNumber}
            onClick={() => onStageClick?.(stage.stageNumber)}
            className={`flex items-center gap-2 p-2 rounded-lg text-left transition-colors ${
              selectedStage === stage.stageNumber
                ? 'bg-gray-100 ring-2 ring-primary'
                : 'hover:bg-gray-50'
            }`}
          >
            <span className={`w-3 h-3 rounded-full ${stage.color}`} />
            <span className="text-gray-700 truncate flex-1">
              {stage.stageNumber}. {stage.name}
            </span>
            <span className="text-gray-400 font-medium">{stage.count}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
