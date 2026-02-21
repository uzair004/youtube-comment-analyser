import { BarChart3, GitCompare, Trophy } from "lucide-react"

const features = [
  {
    icon: BarChart3,
    title: "Emotion Analysis",
    description: "Decode the emotional landscape of any video's comments",
  },
  {
    icon: GitCompare,
    title: "Video Comparison",
    description: "Compare sentiment across multiple videos side by side",
  },
  {
    icon: Trophy,
    title: "Leaderboards",
    description: "Discover the most emotionally engaging content",
  },
]

export function BrandingPanel() {
  return (
    <div className="flex flex-col items-center justify-center gap-10 px-12">
      {/* Brand */}
      <div className="text-center">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-orange-400 bg-clip-text text-transparent">
          CommentPulse
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Understand what your audience really thinks
        </p>
      </div>

      {/* Feature highlights */}
      <div className="w-full max-w-sm space-y-4">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="flex items-start gap-4 rounded-xl bg-white/5 backdrop-blur-sm p-4"
          >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-purple-500/10">
              <feature.icon className="size-5 text-purple-400" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                {feature.title}
              </h3>
              <p className="mt-0.5 text-sm text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
