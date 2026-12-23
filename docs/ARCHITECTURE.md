# Arquitetura do Simulador Balístico Fictício

Este documento descreve a organização de pastas, o fluxo de dados e a responsabilidade de cada camada do software.

## Visão Geral da Estrutura

```text
/
├── docs/                           # Documentação técnica e guias de leitura
│   ├── ARCHITECTURE.md             # Este arquivo (mapa geral das pastas)
│   ├── PHYSICS_MODEL.md            # Equações diferenciais, atmosfera ISA e forças
│   └── DEFENSE_FLOW.md             # Cadeia de interceptação ABM e satélites Thor
│
└── src/
    ├── main.tsx                    # Ponto de entrada React / Vite
    ├── index.css                   # Tokens visuais e Tailwind CSS v4
    │
    ├── app/                        # Orquestração da aplicação
    │   ├── App.tsx                 # Raiz: pré-carregamento, layout e troca de views
    │   └── routes.ts               # Definição única de rotas/menus laterais
    │
    ├── layout/                     # Estrutura visual persistente
    │   ├── AppShell.tsx            # Sidebar retrátil (desktop) + Drawer hambúrguer (mobile)
    │   ├── SidebarNav.tsx          # Lista de navegação compacta/expandida
    │   └── LoadingScreen.tsx       # Tela de pré-carregamento progressivo em estágios
    │
    ├── core/                       # Domínio puro (sem dependência de React/DOM)
    │   ├── types/                  # Interfaces e contratos TypeScript
    │   │   ├── index.ts
    │   │   └── physics.ts
    │   ├── physics/                # Motor numérico determinístico RK4
    │   │   ├── index.ts
    │   │   ├── constants.ts        # Constantes universais (g₀, raio, Kármán)
    │   │   ├── atmosphere.ts       # Modelo ISA, Mach, arrasto e fluxo térmico
    │   │   ├── forces.ts           # Gravidade esférica, ventos e Coriolis
    │   │   ├── engine.ts           # Integrador RK4 e arco suborbital entre territórios
    │   │   ├── interceptor.ts      # Guiamento proporcional ABM (Hit-to-Kill rápido)
    │   │   ├── satelliteDefense.ts # Constelação orbital Thor e "Varas de Deus"
    │   │   ├── monteCarlo.ts       # Amostragem estocástica e cálculo de CEP
    │   │   ├── systemSafety.ts     # Sanitização de float e ring buffers O(1)
    │   │   └── unitTests.ts        # Bateria de testes físicos automáticos
    │   └── telemetry/              # Utilidades de análise e máximos
    │       ├── index.ts
    │       └── telemetryUtils.ts
    │
    ├── data/                       # Dados estáticos fictícios e cenários
    │   ├── index.ts
    │   ├── fictionalGeography.ts   # Territórios Alpha e República Territorial
    │   ├── terrainFeatures.ts      # Relevo, montanhas e cidades seedadas
    │   └── presets.ts              # 6 cenários pré-configurados
    │
    ├── hooks/                      # Integração reativa (camada de estado)
    │   ├── index.ts
    │   ├── useAssetPreloader.ts    # Pré-calcula mapa, trajetória e buffers em etapas
    │   ├── useSimulationConfig.ts  # Configuração ativa de veículo, ambiente e câmera
    │   └── useSimulationEngine.ts  # Loop rAF estável em refs com throttling para UI
    │
    └── features/                   # Módulos funcionais independentes
        ├── simulator/              # Visão principal em tempo real
        │   ├── SimulatorView.tsx
        │   ├── TacticalTimeline.tsx# Linha do tempo compacta das 6 etapas
        │   ├── TelemetryStrip.tsx  # Faixa de métricas em tempo real
        │   ├── PlaybackBar.tsx     # Controles Play/Pause/Velocidade/Exportação
        │   └── canvas/             # Renderizadores gráficos separados por modo
        │       ├── CanvasViewport.tsx
        │       ├── CanvasToolbar.tsx
        │       ├── CanvasLegend.tsx
        │       ├── drawHelpers.ts
        │       ├── renderInstallations.ts
        │       ├── renderView25D.ts
        │       ├── renderProfile.ts
        │       ├── renderOrbital.ts
        │       └── renderRadar.ts
        ├── builder/                # Construtor de foguetes/estágios
        ├── environment/            # Gravidade, atmosfera e ventos
        ├── scenarios/              # Galeria de cenários
        ├── charts/                 # Gráficos dinâmicos (Recharts)
        ├── lab/                    # Equações e testes unitários
        ├── report/                 # Relatório pós-voo e Monte Carlo
        └── docs/                   # Leitor visual da arquitetura no app
```

## Por que essa arquitetura não trava?

1. **Pré-carregamento escalonado (`useAssetPreloader`)**: o relevo, a tabela atmosférica e a trajetória planejada são preparados em fatias assíncronas antes de liberar o simulador.
2. **Loop `requestAnimationFrame` sem recriação (`useSimulationEngine`)**: toda a física roda em `useRef` sem reiniciar o loop a cada frame. A interface React recebe atualizações em taxa controlada (~30 Hz), mantendo 60 FPS fluidos no Canvas.
3. **Renderização modular (`features/simulator/canvas`)**: cada modo (`2.5D`, `Orbital`, `Perfil`, `Radar`) vive em um arquivo próprio e só é executado quando ativo.
4. **Ring buffers limitados (`systemSafety.ts`)**: históricos têm tamanho máximo fixo, impedindo crescimento de memória em execuções longas.

## Fluxo de Dados

```text
data/presets.ts
      │
      ▼
hooks/useSimulationConfig ──► hooks/useAssetPreloader ──► LoadingScreen
      │
      ▼
hooks/useSimulationEngine ◄──► core/physics (RK4, ABM, Thor)
      │
      ├──► CanvasViewport (renderView25D / Orbital / Profile / Radar)
      ├──► TacticalTimeline / TelemetryStrip / PlaybackBar
      └──► ChartsPanel / PostFlightReport
```
