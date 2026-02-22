import { useState, useRef, useEffect } from 'react'
import { Palette, Moon, Sun, Flame, Check } from 'lucide-react'

type Theme = 'light' | 'obsidian' | 'ember'

const THEMES: { id: Theme; label: string; icon: typeof Sun; description: string }[] = [
    { id: 'light', label: 'Default (Light)', icon: Sun, description: 'Clean, professional workspace' },
    { id: 'obsidian', label: 'Obsidian (Dark)', icon: Moon, description: 'Deep tech aesthetics' },
    { id: 'ember', label: 'Ember (Sunset)', icon: Flame, description: 'Warm, high-contrast dark mode' },
]

export function ThemeSwitcher() {
    const [open, setOpen] = useState(false)
    const [activeTheme, setActiveTheme] = useState<Theme>('light')
    const panelRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        // Load saved theme
        const saved = localStorage.getItem('alyra-theme') as Theme
        if (saved && THEMES.some(t => t.id === saved)) {
            applyTheme(saved)
        }
    }, [])

    // Close on outside click
    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
                setOpen(false)
            }
        }
        if (open) document.addEventListener('mousedown', handleClick)
        return () => document.removeEventListener('mousedown', handleClick)
    }, [open])

    const applyTheme = (theme: Theme) => {
        setActiveTheme(theme)
        localStorage.setItem('alyra-theme', theme)

        // Remove all theme classes
        document.documentElement.classList.remove('theme-obsidian', 'theme-ember')

        // Add current theme class if not light
        if (theme === 'obsidian') {
            document.documentElement.classList.add('theme-obsidian')
        } else if (theme === 'ember') {
            document.documentElement.classList.add('theme-ember')
        }
    }

    return (
        <div ref={panelRef} className="relative z-50">
            <button
                onClick={() => setOpen(!open)}
                className="relative p-1.5 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100/80 transition-colors duration-150 focus-ring"
                title="Switch Theme"
            >
                <Palette className="h-[18px] w-[18px]" />
            </button>

            {open && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-white border border-gray-100 rounded-xl shadow-card-elevated z-[100] overflow-hidden">
                    <div className="px-3 py-2 border-b border-gray-100 bg-gray-50/50">
                        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            Theme
                        </h3>
                    </div>

                    <div className="p-1">
                        {THEMES.map(({ id, label, icon: Icon, description }) => (
                            <button
                                key={id}
                                onClick={() => {
                                    applyTheme(id)
                                    setOpen(false)
                                }}
                                className={`w-full text-left flex items-start gap-3 px-3 py-2.5 rounded-lg transition-colors ${activeTheme === id
                                        ? 'bg-primary-50 text-primary-900'
                                        : 'hover:bg-gray-50 text-gray-700'
                                    }`}
                            >
                                <div className={`mt-0.5 flex-shrink-0 ${activeTheme === id ? 'text-primary-600' : 'text-gray-400'}`}>
                                    <Icon className="h-4 w-4" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium">{label}</p>
                                    <p className={`text-xs mt-0.5 ${activeTheme === id ? 'text-primary-600/80' : 'text-gray-500'}`}>
                                        {description}
                                    </p>
                                </div>
                                {activeTheme === id && (
                                    <Check className="h-4 w-4 text-primary-600 flex-shrink-0 mt-0.5" />
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}
