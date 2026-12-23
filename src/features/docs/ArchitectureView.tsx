import React from 'react';
import { Folder } from 'lucide-react';

const FOLDER_CHAIN = [
  {
    path: 'docs/',
    desc: 'Documentação inicial: ARCHITECTURE.md, PHYSICS_MODEL.md e DEFENSE_FLOW.md.',
  },
  {
    path: 'src/app/',
    desc: 'Orquestração raiz (App.tsx) e registro único de rotas/menus (routes.ts).',
  },
  {
    path: 'src/layout/',
    desc: 'Shell responsivo com barra lateral retrátil, menu hambúrguer e tela de pré-carregamento.',
  },
  {
    path: 'src/core/types/',
    desc: 'Contratos TypeScript compartilhados entre física, telemetria e interface.',
  },
  {
    path: 'src/core/physics/',
    desc: 'Integrador RK4, atmosfera ISA, interceptação ABM rápida e satélites Thor.',
  },
  {
    path: 'src/core/telemetry/',
    desc: 'Formatação de unidades e extração de máximos de altitude e velocidade.',
  },
  {
    path: 'src/data/',
    desc: 'Geografia fictícia, relevo seedado e 6 cenários pré-configurados.',
  },
  {
    path: 'src/hooks/',
    desc: 'Pré-carregamento escalonado, estado de configuração e loop rAF em 60 FPS.',
  },
  {
    path: 'src/features/simulator/',
    desc: 'Visão principal, linha do tempo compacta, barra de reprodução e renderizadores Canvas.',
  },
  {
    path: 'src/features/*',
    desc: 'Módulos isolados: cenários, construtor de veículo, planeta, gráficos, laboratório e relatório.',
  },
];

const CANVAS_MODULES = [
  { file: 'CanvasViewport.tsx', role: 'Loop 60 FPS dedicado via refs e ResizeObserver.' },
  { file: 'CanvasToolbar.tsx', role: 'Troca de câmera e menu retrátil de controles.' },
  { file: 'renderView25D.ts', role: 'Dois territórios, oceano, Linha de Kármán e satélites Thor.' },
  { file: 'renderOrbital.ts', role: 'Visão global esférica com arco orbital.' },
  { file: 'renderProfile.ts', role: 'Corte altitude vs alcance com vetores.' },
  { file: 'renderRadar.ts', role: 'Varredura superior top-down e dispersão.' },
];

export const ArchitectureView: React.FC = () => {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-lg font-semibold text-slate-100">Arquitetura do Software</h2>
        <p className="text-sm text-slate-400 mt-1">
          Estrutura modular organizada em camadas independentes. Documentos completos disponíveis em{' '}
          <span className="font-mono text-cyan-400">docs/ARCHITECTURE.md</span>.
        </p>
      </div>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-200">Cadeia de Pastas</h3>
        <div className="divide-y divide-slate-800/80 border-y border-slate-800/80">
          {FOLDER_CHAIN.map((item) => (
            <div key={item.path} className="py-3 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-6">
              <div className="sm:w-52 shrink-0 flex items-center gap-2 font-mono text-xs text-cyan-400">
                <Folder className="w-3.5 h-3.5 shrink-0" />
                <span>{item.path}</span>
              </div>
              <p className="text-sm text-slate-300">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-200">Subsistema de Renderização Canvas</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {CANVAS_MODULES.map((m) => (
            <div key={m.file} className="p-3.5 rounded-xl bg-[#0B111C] border border-slate-800">
              <div className="font-mono text-xs text-emerald-400">{m.file}</div>
              <p className="text-xs text-slate-400 mt-1">{m.role}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-slate-200">Fluxo de Execução</h3>
        <div className="p-4 rounded-xl bg-[#0B111C] border border-slate-800 font-mono text-xs text-slate-300 overflow-x-auto whitespace-pre leading-relaxed">
{`useAssetPreloader  ──►  LoadingScreen (relevo + estrelas + arco RK4)
        │
        ▼
useSimulationEngine (refs, 60 FPS sem travamento)
        │
        ├──► core/physics (RK4, ABM mais rápido, Thor / Varas de Deus)
        └──► CanvasViewport (2.5D · Órbita · Perfil · Radar)`}
        </div>
      </section>
    </div>
  );
};
