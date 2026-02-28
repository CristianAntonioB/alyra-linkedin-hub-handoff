// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { PageContainer } from '@/components/layout/PageContainer'
import { useReferenceData } from '@/hooks/usePosts'
import { useBranding } from '@/hooks/useBranding'
import { cn } from '@/lib/utils'

const stageColors = [
  'bg-indigo-50 border-indigo-100',
  'bg-blue-50 border-blue-100',
  'bg-emerald-50 border-emerald-100',
  'bg-yellow-50 border-yellow-100',
  'bg-orange-50 border-orange-100',
  'bg-rose-50 border-rose-100',
  'bg-pink-50 border-pink-100',
  'bg-indigo-50 border-indigo-100',
  'bg-teal-50 border-teal-100',
  'bg-cyan-50 border-cyan-100',
]

const stageBadgeColors = [
  'text-indigo-600',
  'text-blue-600',
  'text-emerald-600',
  'text-yellow-600',
  'text-orange-600',
  'text-rose-600',
  'text-pink-600',
  'text-indigo-700',
  'text-teal-600',
  'text-cyan-600',
]

const stageMetaColors = [
  'text-indigo-500',
  'text-blue-500',
  'text-emerald-500',
  'text-yellow-600',
  'text-orange-500',
  'text-rose-500',
  'text-pink-500',
  'text-indigo-600',
  'text-teal-500',
  'text-cyan-600',
]

/* Per-stage KPI icons (SVG paths) matching the mockup */
const kpiIcons: Record<number, string> = {
  1: 'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',  // chat bubble
  2: 'M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z',  // bookmark
  3: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',  // checkmark circle
  4: 'M15 12a3 3 0 11-6 0 3 3 0 016 0z|M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z',  // eye
  5: 'M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z',  // user plus
  6: 'M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z',  // phone
  7: 'M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.99 7.99 0 0120 13a7.99 7.99 0 01-2.343 5.657z',  // fire
  8: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',  // clipboard
  9: 'M13 10V3L4 14h7v7l9-11h-7z',  // lightning
  10: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',  // info circle
}

/* Per-stage owner icons */
const ownerIcons: Record<string, string> = {
  single: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  group: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z',
}

function SvgIcon({ d, className }: { d: string; className?: string }) {
  const paths = d.split('|')
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      {paths.map((path, i) => (
        <path key={i} d={path} strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
      ))}
    </svg>
  )
}

export function GrowthLoop() {
  const { growthLoopStages, loading } = useReferenceData()
  const { appName } = useBranding()

  return (
    <PageContainer
      title="Growth Loop Framework"
      subtitle={`${appName}'s 10-stage LinkedIn lead generation system`}
    >
      {loading ? (
        <div className="space-y-8">
          <div className="animate-pulse bg-white rounded-2xl border border-gray-200 p-6">
            <div className="h-5 bg-gray-100 rounded-lg w-32 mb-3" />
            <div className="h-4 bg-gray-100 rounded-lg w-3/4" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="animate-pulse bg-gray-100 rounded-2xl p-6 h-48">
                <div className="h-4 bg-gray-200 rounded-lg w-1/3 mb-3" />
                <div className="h-3 bg-gray-200 rounded-lg w-3/4" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {/* How It Works */}
          <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full -mr-16 -mt-16 opacity-50" />
            <div className="relative flex flex-col md:flex-row md:items-start md:space-x-8">
              <div className="flex-shrink-0 mb-4 md:mb-0">
                <div className="h-12 w-12 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                  </svg>
                </div>
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-bold text-gray-900 mb-4">How It Works</h2>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="flex items-start space-x-3">
                    <div className="mt-1 flex-shrink-0 w-5 h-5 text-indigo-500 bg-indigo-50 rounded-full flex items-center justify-center">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M13 10V3L4 14h7v7l9-11h-7z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
                      </svg>
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      <span className="font-semibold text-gray-900">Strategic 10-Stage Funnel:</span> Use this framework to move prospects from initial discovery to high-value partnerships through structured lead generation stages.
                    </p>
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="mt-1 flex-shrink-0 w-5 h-5 text-indigo-500 bg-indigo-50 rounded-full flex items-center justify-center">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
                      </svg>
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed">
                      <span className="font-semibold text-gray-900">Balanced Distribution:</span> Assign specific stages to your posts to maintain a healthy mix of top-of-funnel reach and bottom-of-funnel conversion.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Stages Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {growthLoopStages.map((stage, index) => {
              const colorIdx = index % stageColors.length
              const isGroupOwner = stage.owner === 'Both'
              return (
                <article
                  key={stage.stage_number}
                  className={cn(
                    'growth-card rounded-2xl p-6 flex flex-col justify-between h-48',
                    stageColors[colorIdx]
                  )}
                >
                  <div>
                    <div className="flex items-center space-x-3 mb-3">
                      <span className={cn(
                        'w-8 h-8 rounded-full bg-white flex items-center justify-center font-bold text-sm shadow-sm',
                        stageBadgeColors[colorIdx]
                      )}>
                        {stage.stage_number}
                      </span>
                      <h3 className="text-base font-bold text-gray-900">{stage.stage_name}</h3>
                    </div>
                    <p className="text-sm text-gray-600 font-medium">
                      {stage.alyra_translation}
                    </p>
                  </div>
                  <div className={cn(
                    'flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider mt-4',
                    stageMetaColors[colorIdx]
                  )}>
                    <span className="flex items-center">
                      <svg className="w-3.5 h-3.5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                      </svg>
                      {stage.cadence || 'Varies'}
                    </span>
                    <span className="flex items-center">
                      <SvgIcon d={kpiIcons[stage.stage_number] || kpiIcons[1]} className="w-3.5 h-3.5 mr-1" />
                      {stage.primary_kpi || 'N/A'}
                    </span>
                    <span className="flex items-center">
                      <SvgIcon
                        d={isGroupOwner ? ownerIcons.group : ownerIcons.single}
                        className="w-3.5 h-3.5 mr-1"
                      />
                      {stage.owner || 'Both'}
                    </span>
                  </div>
                </article>
              )
            })}
          </div>

          {/* Recommended Weekly Distribution */}
          <section className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
            <h2 className="text-lg font-bold text-gray-900 mb-8">Recommended Weekly Distribution</h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center p-4 rounded-xl bg-indigo-50/50">
                <div className="text-3xl font-bold text-indigo-600">2-3</div>
                <div className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest mt-1">Storytelling</div>
              </div>
              <div className="text-center p-4 rounded-xl bg-blue-50/50">
                <div className="text-3xl font-bold text-blue-600">2-3</div>
                <div className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mt-1">Tactical</div>
              </div>
              <div className="text-center p-4 rounded-xl bg-emerald-50/50">
                <div className="text-3xl font-bold text-emerald-600">1</div>
                <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mt-1">Lead Magnet</div>
              </div>
              <div className="text-center p-4 rounded-xl bg-orange-50/50">
                <div className="text-3xl font-bold text-orange-600">1</div>
                <div className="text-[10px] font-bold text-orange-400 uppercase tracking-widest mt-1">Community</div>
              </div>
              <div className="text-center p-4 rounded-xl bg-cyan-50/50">
                <div className="text-3xl font-bold text-cyan-600">1-2</div>
                <div className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest mt-1">AI News</div>
              </div>
            </div>
          </section>
        </div>
      )}
    </PageContainer>
  )
}
