import React from 'react';
import './AlgorithmControls.css';
import { Play, Pause, SkipBack, SkipForward, RotateCcw } from 'lucide-react';

interface AlgorithmControlsProps {
  currentStep: number;
  totalSteps: number;
  isPlaying: boolean;
  speed: number;
  onPlay: () => void;
  onPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onReset: () => void;
  onSpeedChange: (speed: number) => void;
  onStepSelect: (step: number) => void;
}

export const AlgorithmControls: React.FC<AlgorithmControlsProps> = ({
  currentStep,
  totalSteps,
  isPlaying,
  speed,
  onPlay,
  onPause,
  onNext,
  onPrev,
  onReset,
  onSpeedChange,
  onStepSelect,
}) => {
  const speeds = [0.5, 1, 1.5, 2];

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onStepSelect(parseInt(e.target.value, 10));
  };

  const isAtStart = currentStep === 0;
  const isAtEnd = totalSteps > 0 && currentStep === totalSteps;

  return (
    <div className="algo-controls-card">
      {/* Top Row: Playback Buttons & Speed */}
      <div className="algo-controls-top">
        {/* Playback Button Group */}
        <div className="playback-btn-group">
          <button
            className="ctrl-btn icon-btn"
            onClick={onReset}
            title="Reset to Start"
            aria-label="Reset to start"
          >
            <RotateCcw size={16} />
          </button>

          <button
            className="ctrl-btn icon-btn"
            onClick={onPrev}
            disabled={isAtStart || isPlaying}
            title="Previous Step"
            aria-label="Previous step"
          >
            <SkipBack size={16} />
          </button>

          <button
            className={`ctrl-btn play-pause-btn ${isPlaying ? 'is-playing' : ''}`}
            onClick={isPlaying ? onPause : onPlay}
            disabled={isAtEnd && !isPlaying}
            title={isPlaying ? 'Pause Traversal' : 'Play Traversal'}
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? <Pause size={18} /> : <Play size={18} style={{ marginLeft: '2px' }} />}
            <span>{isPlaying ? 'Pause' : isAtEnd ? 'Finished' : 'Play'}</span>
          </button>

          <button
            className="ctrl-btn icon-btn"
            onClick={onNext}
            disabled={isAtEnd || isPlaying}
            title="Next Step"
            aria-label="Next step"
          >
            <SkipForward size={16} />
          </button>
        </div>

        {/* Speed Selector */}
        <div className="speed-selector-group">
          <span className="speed-label">Speed:</span>
          <div className="speed-pills">
            {speeds.map((s) => (
              <button
                key={s}
                className={`speed-pill ${speed === s ? 'active' : ''}`}
                onClick={() => onSpeedChange(s)}
              >
                {s}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Scrubber & Progress */}
      <div className="algo-controls-scrubber">
        <div className="scrubber-track-wrapper">
          <input
            type="range"
            min={0}
            max={totalSteps}
            value={currentStep}
            onChange={handleSliderChange}
            className="scrubber-slider"
            disabled={totalSteps === 0 || isPlaying}
          />
        </div>
        <div className="scrubber-step-counter">
          Step <span className="current-num">{currentStep}</span> /{' '}
          <span className="total-num">{totalSteps}</span>
        </div>
      </div>
    </div>
  );
};

