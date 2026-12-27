import React, { useEffect, useRef } from 'react';
import { ScenarioMode } from '../types/health';
import { useLanguage } from '../i18n/LanguageContext';

interface LiveEcgCanvasProps {
  heartRate: number;
  isPowered: boolean;
  scenario: ScenarioMode;
  height?: number;
  className?: string;
}

// Synthetic P-QRS-T morphology generator
function ecgSample(phase: number, scenario: ScenarioMode): number {
  const p = 0.16 * Math.exp(-Math.pow((phase - 0.14) / 0.032, 2));
  const q = -0.14 * Math.exp(-Math.pow((phase - 0.25) / 0.011, 2));
  const rAmp = scenario === 'abnormal' || scenario === 'tachycardia' ? 1.12 : 0.96;
  const r = rAmp * Math.exp(-Math.pow((phase - 0.28) / 0.013, 2));
  const s = -0.28 * Math.exp(-Math.pow((phase - 0.31) / 0.013, 2));
  const tAmp = scenario === 'abnormal' || scenario === 'hypothermia' ? 0.19 : 0.28;
  const t = tAmp * Math.exp(-Math.pow((phase - 0.49) / 0.055, 2));
  const noise =
    scenario === 'abnormal'
      ? Math.sin(phase * 39) * 0.03
      : Math.sin(phase * 19) * 0.008;
  return p + q + r + s + t + noise;
}

export const LiveEcgCanvas: React.FC<LiveEcgCanvasProps> = ({
  heartRate,
  isPowered,
  scenario,
  height = 128,
  className = '',
}) => {
  const { t } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ heartRate, isPowered, scenario });

  useEffect(() => {
    stateRef.current = { heartRate, isPowered, scenario };
  }, [heartRate, isPowered, scenario]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const samples = new Array<number>(280).fill(0);
    let cursor = 0;
    let phase = 0;
    let lastTime = performance.now();
    let rafId = 0;

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || 320;
      const h = canvas.clientHeight || height;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const { heartRate: hr, isPowered: on, scenario: sc } = stateRef.current;

      const steps = Math.max(1, Math.round(dt * 120));
      const beatsPerSec = Math.max(0.6, hr / 60);
      for (let i = 0; i < steps; i++) {
        if (on) {
          phase = (phase + (1 / 120) * beatsPerSec) % 1;
          samples[cursor] = ecgSample(phase, sc);
        } else {
          samples[cursor] = 0;
        }
        cursor = (cursor + 1) % samples.length;
      }

      ctx.fillStyle = '#071426';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y < h; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const baseline = h * 0.62;
      const amp = h * 0.42;
      const isAlert = on && (sc === 'abnormal' || sc === 'tachycardia' || hr > 110 || hr < 55);
      const lineColor = !on ? '#334155' : isAlert ? '#fb7185' : '#22d3ee';

      ctx.save();
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 2.1;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.shadowColor = lineColor;
      ctx.shadowBlur = on ? 8 : 0;

      ctx.beginPath();
      for (let i = 0; i < samples.length; i++) {
        const idx = (cursor + i) % samples.length;
        const x = (i / (samples.length - 1)) * w;
        const y = baseline - samples[idx] * amp;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      if (on) {
        const lastVal = samples[(cursor - 1 + samples.length) % samples.length];
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(w - 2, baseline - lastVal * amp, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [height]);

  return (
    <div dir="ltr" className={`relative rounded-lg overflow-hidden border border-navy-700/80 ${className}`}>
      <canvas
        ref={canvasRef}
        style={{ height }}
        className="w-full block"
      />
      <div className="pointer-events-none absolute top-2 left-2.5 flex items-center gap-2 text-[10px] font-mono text-cyan-200/80">
        <span>{t('ecgTitle')}</span>
        <span aria-hidden="true">·</span>
        <span>25 mm/s</span>
      </div>
      <div className="pointer-events-none absolute top-2 right-2.5 text-[10px] font-mono tabular-nums text-cyan-300">
        {isPowered ? `${heartRate} BPM` : t('flatlineOff')}
      </div>
    </div>
  );
};
