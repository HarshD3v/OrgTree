import React, { useEffect, useRef } from 'react';
import './SilverWave.css';

export const SilverWave: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 600);

    const handleResize = () => {
      if (!canvas || !canvas.parentElement) return;
      width = canvas.width = canvas.parentElement.clientWidth;
      height = canvas.height = canvas.parentElement.clientHeight;
      drawWave();
    };

    window.addEventListener('resize', handleResize);

    // Draw the static/subtle flowing metallic silver mesh wave exactly like the screenshot
    const drawWave = () => {
      ctx.clearRect(0, 0, width, height);

      // Baseline for the wave in the lower region of the overview
      const baseY = height * 0.72;
      const waveAmplitude1 = 65;
      const waveAmplitude2 = 45;
      const waveLength = width * 0.85;

      // Draw subtle background ambient silver glow
      const glowGrad = ctx.createRadialGradient(
        width * 0.45,
        baseY - 20,
        10,
        width * 0.45,
        baseY - 20,
        width * 0.4,
      );
      glowGrad.addColorStop(0, 'rgba(230, 230, 230, 0.045)');
      glowGrad.addColorStop(0.5, 'rgba(180, 180, 180, 0.015)');
      glowGrad.addColorStop(1, 'rgba(5, 5, 5, 0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(0, 0, width, height);

      // Generate the particle mesh ribbon
      // Number of horizontal strands in the ribbon
      const strands = 14;
      // Points per strand
      const steps = Math.floor(width / 7);

      for (let s = 0; s < strands; s++) {
        const strandOffset = (s - strands / 2) * 5;
        const phase = s * 0.08;

        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const x = (i / steps) * width;
          // Smooth composite sine wave
          const normX = x / waveLength;
          const y =
            baseY +
            strandOffset +
            Math.sin(normX * Math.PI * 2.2 + phase) * waveAmplitude1 * Math.sin(normX * Math.PI * 0.95) +
            Math.cos(normX * Math.PI * 3.4 - phase) * waveAmplitude2 * 0.4;

          // Draw dotted particles along the strand
          // Distance from center affects particle size and opacity
          const centerDist = Math.abs(x - width * 0.5) / (width * 0.5);
          const alphaFade = Math.max(0, 1 - Math.pow(centerDist, 1.6));
          const strandFade = 1 - Math.abs(s - strands / 2) / (strands / 2);
          const alpha = alphaFade * strandFade * 0.55;

          if (alpha > 0.01 && i % 2 === 0) {
            ctx.fillStyle = `rgba(220, 220, 225, ${alpha.toFixed(3)})`;
            const dotSize = s === 7 || s === 6 ? 1.3 : 0.85;
            ctx.fillRect(x, y, dotSize, dotSize);
          }
        }
      }

      // Draw primary high-intensity silver crest lines
      const crestCount = 3;
      for (let c = 0; c < crestCount; c++) {
        ctx.beginPath();
        const crestOffset = (c - 1) * 3;
        for (let i = 0; i <= steps; i++) {
          const x = (i / steps) * width;
          const normX = x / waveLength;
          const y =
            baseY +
            crestOffset +
            Math.sin(normX * Math.PI * 2.2) * waveAmplitude1 * Math.sin(normX * Math.PI * 0.95) +
            Math.cos(normX * Math.PI * 3.4) * waveAmplitude2 * 0.4;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        const lineGrad = ctx.createLinearGradient(0, 0, width, 0);
        lineGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        lineGrad.addColorStop(0.2, 'rgba(235, 235, 235, 0.2)');
        lineGrad.addColorStop(0.48, 'rgba(255, 255, 255, 0.7)');
        lineGrad.addColorStop(0.65, 'rgba(220, 220, 220, 0.35)');
        lineGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

        ctx.strokeStyle = lineGrad;
        ctx.lineWidth = c === 1 ? 1.5 : 0.8;
        ctx.shadowColor = 'rgba(255, 255, 255, 0.35)';
        ctx.shadowBlur = c === 1 ? 8 : 4;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Secondary floating subtle accent ribbon above
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const x = (i / steps) * width;
        const normX = x / waveLength;
        const y =
          baseY -
          120 +
          Math.sin(normX * Math.PI * 1.8 + 0.4) * 55 * Math.sin(normX * Math.PI * 0.85);

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const secondaryGrad = ctx.createLinearGradient(0, 0, width, 0);
      secondaryGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      secondaryGrad.addColorStop(0.35, 'rgba(220, 220, 220, 0.15)');
      secondaryGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.32)');
      secondaryGrad.addColorStop(0.8, 'rgba(200, 200, 200, 0.08)');
      secondaryGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.strokeStyle = secondaryGrad;
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    drawWave();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div className="silver-wave-container" aria-hidden="true">
      <canvas ref={canvasRef} className="silver-wave-canvas" />
    </div>
  );
};

