import React from 'react';
import { PRESET_SCENARIOS } from '../../data/presets';
import { PresetScenario } from '../../core/types/physics';
import { Check } from 'lucide-react';

interface PresetScenariosProps {
  selectedPresetId: string;
  onSelectPreset: (preset: PresetScenario) => void;
  disabled?: boolean;
}

export const PresetScenarios: React.FC<PresetScenariosProps> = ({
  selectedPresetId,
  onSelectPreset,
  disabled = false,
}) => {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-100">Cenários</h2>
        <p className="text-sm text-slate-400">Escolha uma missão para carregar no simulador.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {PRESET_SCENARIOS.map((preset) => {
          const isSelected = selectedPresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => !disabled && onSelectPreset(preset)}
              disabled={disabled}
              className={`text-left p-4 rounded-xl border transition-colors cursor-pointer disabled:opacity-50 ${
                isSelected
                  ? 'bg-[#0F1828] border-cyan-500/50'
                  : 'bg-[#0B111C] border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-100">{preset.title}</h3>
                {isSelected && <Check className="w-4 h-4 text-cyan-400 shrink-0" />}
              </div>
              <p className="text-xs text-slate-400 mt-1 line-clamp-2">{preset.subtitle}</p>
              <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center gap-2 text-xs font-mono tabular-nums text-slate-400">
                <span>{preset.expectedOutcomes.approxRangeKm} km</span>
                <span aria-hidden="true">·</span>
                <span className="text-cyan-400">apogeu {preset.expectedOutcomes.approxApogeeKm} km</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
