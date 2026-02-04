import { PageContainer } from '@/components/layout/PageContainer'
import { useReferenceData } from '@/hooks/usePosts'
import { Users, Clock, Target } from 'lucide-react'
import { cardBase } from '@/lib/utils'

const stageColors = [
  'bg-purple-100 border-purple-200',
  'bg-blue-100 border-blue-200',
  'bg-green-100 border-green-200',
  'bg-yellow-100 border-yellow-200',
  'bg-orange-100 border-orange-200',
  'bg-red-100 border-red-200',
  'bg-pink-100 border-pink-200',
  'bg-indigo-100 border-indigo-200',
  'bg-teal-100 border-teal-200',
  'bg-cyan-100 border-cyan-200',
]

export function GrowthLoop() {
  const { growthLoopStages, loading } = useReferenceData()

  return (
    <PageContainer
      title="Growth Loop Framework"
      subtitle="Alyra's 10-stage LinkedIn lead generation system"
    >
      {loading ? (
        <div className="space-y-6">
          <div className="animate-pulse bg-white rounded-xl border border-gray-100 shadow-card p-6">
            <div className="h-5 bg-gray-100 rounded-lg w-32 mb-3" />
            <div className="h-4 bg-gray-100 rounded-lg w-3/4" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="animate-pulse bg-gray-100 rounded-xl p-6">
                <div className="h-4 bg-gray-200 rounded-lg w-1/3 mb-3" />
                <div className="h-3 bg-gray-200 rounded-lg w-3/4" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Overview */}
          <div className={`${cardBase} p-6`}>
            <h3 className="text-lg font-medium text-gray-900 mb-2">How It Works</h3>
            <p className="text-gray-600">
              The Growth Loop is Alyra's 10-stage framework for LinkedIn lead generation. Each stage serves a specific purpose in the funnel, from reaching new audiences to converting engaged followers into partners. Assign a stage to each post to ensure balanced content distribution.
            </p>
          </div>

          {/* Stages Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {growthLoopStages.map((stage, index) => (
              <div
                key={stage.stage_number}
                className={`rounded-xl border shadow-card border-opacity-60 p-6 ${stageColors[index % stageColors.length]}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center justify-center w-8 h-8 rounded-full bg-white text-gray-900 font-bold text-sm shadow-sm">
                      {stage.stage_number}
                    </span>
                    <h4 className="font-semibold text-gray-900">{stage.stage_name}</h4>
                  </div>
                </div>

                <p className="text-sm text-gray-700 mb-4">
                  {stage.alyra_translation}
                </p>

                <div className="grid grid-cols-3 gap-4 text-xs">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-gray-500" />
                    <span className="text-gray-600">{stage.cadence || 'Varies'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Target className="h-3.5 w-3.5 text-gray-500" />
                    <span className="text-gray-600 truncate" title={stage.primary_kpi || ''}>
                      {stage.primary_kpi || 'N/A'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-gray-500" />
                    <span className="text-gray-600">{stage.owner || 'Both'}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Stage Distribution Guide */}
          <div className={`${cardBase} p-6`}>
            <h3 className="text-lg font-medium text-gray-900 mb-4">Recommended Weekly Distribution</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">2-3</div>
                <div className="text-xs text-gray-500">Storytelling</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">2-3</div>
                <div className="text-xs text-gray-500">Tactical</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">1</div>
                <div className="text-xs text-gray-500">Lead Magnet</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">1</div>
                <div className="text-xs text-gray-500">Repurpose</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-cyan-600">1-2</div>
                <div className="text-xs text-gray-500">AI News</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  )
}
