import React, { useId } from 'react';
import { motion } from 'motion/react';

interface ScoreGaugeProps {
  score: number;
  maxScore?: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({
  score,
  maxScore = 100,
  size = 152,
  strokeWidth = 11,
  label,
}) => {
  const gradId = useId();
  const clamped = Math.max(0, Math.min(maxScore, score));
  const pct = maxScore > 0 ? clamped / maxScore : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - pct);

  const band =
    pct >= 0.75
      ? {
          from: '#10b981',
          to: '#0d9488',
          track: 'stroke-emerald-100 dark:stroke-emerald-950/60',
          text: 'text-emerald-700 dark:text-emerald-400',
          statusText: 'Strong',
        }
      : pct >= 0.5
        ? {
            from: '#f59e0b',
            to: '#ea580c',
            track: 'stroke-amber-100 dark:stroke-amber-950/60',
            text: 'text-amber-700 dark:text-amber-400',
            statusText: 'Developing',
          }
        : {
            from: '#f43f5e',
            to: '#dc2626',
            track: 'stroke-rose-100 dark:stroke-rose-950/60',
            text: 'text-rose-700 dark:text-rose-400',
            statusText: 'Needs Attention',
          };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="inline-flex flex-col items-center gap-2"
    >
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={band.from} />
              <stop offset="100%" stopColor={band.to} />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className={band.track}
          />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            stroke={`url(#${gradId})`}
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset }}
            transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-mono text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
            {clamped}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            of {maxScore}
          </span>
        </div>
      </div>
      <div className="text-center">
        {label && (
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{label}</p>
        )}
        <p className={`text-xs font-semibold ${band.text}`}>{band.statusText}</p>
      </div>
    </motion.div>
  );
};
