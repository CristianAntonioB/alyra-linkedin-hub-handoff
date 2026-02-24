import { CURATED_ICONS } from '@/lib/iconMap'
import type { FeatureHighlight } from '@/lib/types'
import { BRANDING_DEFAULTS } from '@/contexts/brandingTypes'

interface LoginPagePreviewProps {
  appName: string
  tagline: string
  footerText: string
  logoUrl: string | null
  welcomeHeading: string
  welcomeSubtitle: string
  featureHighlights: FeatureHighlight[]
  gradientStart: string
  gradientEnd: string
  accentColor: string
}

export function LoginPagePreview({
  appName,
  tagline,
  footerText,
  logoUrl,
  welcomeHeading,
  welcomeSubtitle,
  featureHighlights,
  gradientStart,
  gradientEnd,
  accentColor,
}: LoginPagePreviewProps) {
  const displayName = appName || BRANDING_DEFAULTS.appName
  const displayTagline = tagline || BRANDING_DEFAULTS.tagline

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden shadow-sm">
      {/* Mini browser chrome */}
      <div className="bg-gray-100 px-3 py-1.5 flex items-center gap-1.5 border-b border-gray-200">
        <div className="w-2 h-2 rounded-full bg-red-400" />
        <div className="w-2 h-2 rounded-full bg-yellow-400" />
        <div className="w-2 h-2 rounded-full bg-green-400" />
        <div className="flex-1 mx-4 h-4 bg-white rounded flex items-center px-2">
          <span className="text-[8px] text-gray-400 truncate">yourapp.com/login</span>
        </div>
      </div>

      {/* Page content */}
      <div className="flex h-[260px]">
        {/* Left panel */}
        <div
          className="w-[55%] p-4 flex flex-col justify-between relative overflow-hidden"
          style={{ background: `linear-gradient(135deg, ${gradientStart}, ${gradientEnd})` }}
        >
          {/* Decorative circles */}
          <div className="absolute top-0 right-0 w-16 h-16 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

          {/* Logo / App name */}
          <div className="relative z-10">
            {logoUrl ? (
              <img src={logoUrl} alt={displayName} className="h-4 max-w-[80px] object-contain mb-0.5" />
            ) : (
              <div className="text-[11px] font-bold text-white">{displayName}</div>
            )}
            <div className="text-[7px] text-white/70">{displayTagline}</div>
          </div>

          {/* Feature cards */}
          <div className="relative z-10 space-y-1.5">
            {featureHighlights.slice(0, 4).map((feat, i) => {
              const Icon = CURATED_ICONS[feat.icon]
              return (
                <div key={i} className="flex items-center gap-1.5">
                  <div className="w-4 h-4 bg-white/10 rounded flex items-center justify-center shrink-0">
                    {Icon && <Icon className="w-2.5 h-2.5 text-white" />}
                  </div>
                  <span className="text-[7px] font-medium text-white truncate">{feat.title}</span>
                </div>
              )
            })}
          </div>

          {/* Footer */}
          <div className="relative z-10">
            <span className="text-[6px] text-white/50 truncate block">{footerText}</span>
          </div>
        </div>

        {/* Right panel */}
        <div className="w-[45%] bg-white p-4 flex flex-col justify-center">
          <div className="text-[10px] font-semibold text-gray-900 mb-0.5 truncate">
            {welcomeHeading || BRANDING_DEFAULTS.welcomeHeading}
          </div>
          <div className="text-[7px] text-gray-400 mb-3 truncate">
            {welcomeSubtitle || BRANDING_DEFAULTS.welcomeSubtitle}
          </div>

          {/* Faux form */}
          <div className="space-y-1.5">
            <div className="h-3 bg-gray-50 rounded border border-gray-200" />
            <div className="h-3 bg-gray-50 rounded border border-gray-200" />
            <div
              className="h-4 rounded text-[7px] text-white font-medium flex items-center justify-center"
              style={{ backgroundColor: accentColor }}
            >
              Sign In
            </div>
          </div>

          {/* Faux divider */}
          <div className="flex items-center gap-2 my-2">
            <hr className="flex-1 border-gray-100" />
            <span className="text-[6px] text-gray-300">or</span>
            <hr className="flex-1 border-gray-100" />
          </div>

          {/* Faux SSO button */}
          <div className="h-3.5 rounded border border-gray-200 flex items-center justify-center gap-1">
            <div className="w-2 h-2 rounded-full bg-gray-200" />
            <span className="text-[6px] text-gray-400">Continue with Google</span>
          </div>
        </div>
      </div>
    </div>
  )
}
