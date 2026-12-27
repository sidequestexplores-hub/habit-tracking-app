type GrowthVisualProps = {
  progress: number
  activeStreaks: number
}

const leaves = [
  { x: 115, y: 145, rotate: -8, threshold: 0 },
  { x: 143, y: 128, rotate: 82, threshold: 15 },
  { x: 116, y: 108, rotate: -6, threshold: 30 },
  { x: 140, y: 91, rotate: 82, threshold: 45 },
  { x: 119, y: 72, rotate: -5, threshold: 60 },
  { x: 137, y: 53, rotate: 82, threshold: 75 },
  { x: 129, y: 34, rotate: 35, threshold: 90 },
]

function GrowthVisual({ progress, activeStreaks }: GrowthVisualProps) {
  return (
    <div className="growth-scene" aria-hidden="true">
      <span className="growth-orbit orbit-one" />
      <span className="growth-orbit orbit-two" />
      <span className="growth-spark spark-one">✦</span>
      <span className="growth-spark spark-two">✧</span>
      <span className="growth-check-bubble">✓</span>
      <svg className="growth-plant" viewBox="0 0 260 230" role="presentation">
        <ellipse className="plant-shadow" cx="130" cy="204" rx="62" ry="9" />
        <g className="plant-sway">
          <path className="plant-stem" pathLength="100" strokeDasharray="100" strokeDashoffset={Math.max(0, 42 - progress * 0.42)} d="M130 188 C119 156 141 135 130 105 C118 76 140 55 130 30" />
          <path className="plant-branch" d="M129 145 C116 136 107 126 101 112 M134 126 C149 118 154 107 157 95 M129 105 C113 96 107 86 104 76 M135 88 C149 79 152 68 153 58" />
          {leaves.map((leaf) => (
            <path
              className={`plant-leaf${progress >= leaf.threshold ? ' grown' : ''}`}
              d="M0 0 C-13 -16 -5 -31 13 -34 C26 -21 19 -6 0 0Z"
              key={leaf.threshold}
              transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rotate})`}
            />
          ))}
          <circle className="plant-bloom-center" cx="130" cy="25" r="5" />
          <path className="plant-bloom" d="M130 12 C134 17 134 20 130 24 C126 20 126 17 130 12Z M143 25 C138 29 135 29 131 25 C135 21 138 21 143 25Z M130 38 C126 33 126 30 130 26 C134 30 134 33 130 38Z M117 25 C122 21 125 21 129 25 C125 29 122 29 117 25Z" />
        </g>
        <path className="plant-pot-rim" d="M87 179 Q130 187 173 179 L168 190 Q130 199 92 190Z" />
        <path className="plant-pot" d="M94 190 Q130 199 166 190 L157 220 Q130 228 103 220Z" />
        <path className="plant-pot-detail" d="M111 204 Q130 209 149 204" />
      </svg>
      <div className="growth-orbit-label"><span>🔥</span> {activeStreaks ? `${activeStreaks} growing` : 'Ready to grow'}</div>
    </div>
  )
}

export default GrowthVisual
