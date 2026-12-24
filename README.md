# Simulador Balístico Fictício

Seja bem-vindo ao **Simulador Balístico Fictício**. Caso esta seja a sua primeira visita à plataforma, não há motivo para receio: o ambiente foi cuidadosamente concebido para acolher tanto curiosos quanto estudantes interessados em compreender, de modo visual e intuitivo, o comportamento de lançamentos aeroespaciais em um cenário inteiramente fictício. Ao longo desta leitura, você encontrará uma apresentação clara da proposta do sistema, uma descrição ordenada de cada seção disponível no menu e, por fim, uma explicação acessível da arquitetura de pastas que sustenta a aplicação.

---

## 1. Apresentação da Plataforma

Antes de explorar os controles, convém compreender o que acontece na tela assim que a página conclui o seu breve carregamento inicial. Em vez de exibir todos os elementos simultaneamente — o que poderia sobrecarregar o navegador —, o sistema prepara gradualmente o relevo dos territórios, o campo estelar e o arco previsto da trajetória, assegurando que a experiência transcorra com fluidez desde o primeiro instante.

Uma vez pronto o cenário, você se depara com dois territórios imaginários separados por um oceano central: à esquerda, situa-se a **Federação Alpha**, de onde parte o míssil de teste; à direita, encontra-se a **República Territorial**, protegida por uma bateria de defesa antimíssil (**ABM**). Acima da Linha de Kármán — fronteira simbólica entre a atmosfera e o espaço —, orbita a constelação de satélites **Thor**, encarregada da retaliação cinética após a neutralização do projétil. Em termos simples, o fluxo narrativo obedece a uma sequência lógica: o míssil é lançado, ganha altitude em um arco acentuado sobre o oceano, ingressa na zona de detecção do radar adversário, é interceptado no espaço por um veículo mais veloz e, na sequência, observa-se a descida das chamadas **Varas de Deus** em direção às instalações de origem.

---

## 2. Como Navegar pelo Menu

Para que o espaço de visualização permaneça sempre amplo e confortável, a navegação adapta-se naturalmente ao tamanho da sua tela. Em computadores e monitores maiores, a barra lateral à esquerda pode ser recolhida ou expandida por meio do botão localizado ao lado do título. Em celulares e tablets, por sua vez, o menu permanece oculto sob o botão superior à esquerda: ao tocá-lo, o ícone alterna para **X** e o painel desliza suavemente para a tela; ao tocar novamente no **X**, em qualquer área externa ou ao pressionar a tecla `Esc`, o menu se fecha com a mesma naturalidade.

---

## 3. Explicação Lógica das Seções

Cada aba do menu cumpre um papel específico dentro da jornada de experimentação. Para facilitar o primeiro contato, as seções foram organizadas em três grupos — **Operação**, **Ajustes** e **Análise** —, acompanhando a ordem natural em que alguém costuma utilizar o simulador.

### Operação

- **Simulador:** Trata-se do núcleo interativo da plataforma. Nessa área, você acompanha a linha do tempo resumida das seis fases da missão, visualiza o mapa em quatro perspectivas distintas (**2.5D**, **Órbita**, **Perfil** e **Radar**) e recorre ao menu retrátil **Controles** para alternar a defesa automática, disparar manualmente o interceptor, acionar as Varas de Deus, ajustar a visualização atmosférica ou aproximar a câmera. Logo abaixo da tela principal, situam-se os comandos de reprodução (**Iniciar**, **Pausar**, **Reiniciar**, multiplicador de velocidade e exportação em CSV) acompanhados de um painel objetivo com altitude, velocidade, alcance e situação das hastes orbitais.
- **Cenários:** Para quem deseja experimentar imediatamente diferentes comportamentos físicos sem configurar variáveis uma a uma, esta seção reúne seis missões prontas. Basta selecionar qualquer uma delas para que o simulador atualize automaticamente o veículo, o ambiente e o enquadramento do trajeto.

### Ajustes

- **Veículo:** Destinada à personalização do foguete ou projétil, esta seção permite alterar estágios, massa de propelente, empuxo, impulso específico e formato da ogiva. Ao concluir as modificações, o botão **Aplicar ao simulador** conduz você diretamente de volta à visualização principal já atualizada.
- **Planeta:** Aqui, o usuário modifica as condições do mundo fictício onde ocorre o lançamento. É possível ajustar a gravidade superficial, o raio planetário, a densidade atmosférica, o efeito de Coriolis e as camadas de vento, além de escolher predefinições que simulam diferentes tipos de corpos celestes.

### Análise

- **Gráficos:** Enquanto o simulador traduz o voo em movimento, esta seção traduz os mesmos dados em curvas comparativas de altitude, velocidade, número de Mach, forças atuantes e aceleração. Assim, torna-se mais fácil perceber em que instante o veículo enfrenta maior resistência do ar ou atinge o seu apogeu.
- **Relatório:** Concluído o voo, esta aba consolida os principais resultados numéricos — como apogeu máximo, alcance total, velocidade final e energia cinética — e ainda oferece um ensaio estocástico baseado no método de Monte Carlo para estimar a dispersão do impacto.
- **Física:** Voltada a quem aprecia compreender os fundamentos matemáticos por trás da animação, esta área apresenta as leis físicas empregadas no cálculo e disponibiliza uma bateria de testes automáticos que verifica a consistência do motor numérico.
- **Arquitetura:** Por fim, esta seção oferece um panorama interno do próprio software, permitindo consultar diretamente na interface a função de cada pasta e de cada módulo de renderização.

---

## 4. Arquitetura de Pastas e Organização do Software

A estrutura de diretórios foi planejada sob o princípio da separação de responsabilidades. Em outras palavras, cada pasta responde por uma tarefa bem delimitada, o que facilita tanto a leitura para quem chega ao projeto quanto a manutenção futura do código.

```text
/
├── docs/                       # Guias escritos de referência do projeto
│   ├── ARCHITECTURE.md         # Visão detalhada da estrutura e do fluxo de dados
│   ├── PHYSICS_MODEL.md        # Equações diferenciais, atmosfera e estabilidade
│   └── DEFENSE_FLOW.md         # Sequência de interceptação e retaliação orbital
│
└── src/
    ├── main.tsx                # Ponto de partida que conecta a interface ao navegador
    ├── index.css               # Definições globais de estilo, cores e tipografia
    │
    ├── app/                    # Coordenação central da aplicação
    │   ├── App.tsx             # Gerencia pré-carregamento, estado global e troca de abas
    │   └── routes.ts           # Registro único dos itens exibidos no menu
    │
    ├── layout/                 # Estrutura visual comum a todas as seções
    │   ├── AppShell.tsx        # Barra lateral retrátil (desktop) e menu móvel (mobile/tablet)
    │   ├── SidebarNav.tsx      # Lista reutilizável de botões de navegação por grupo
    │   └── LoadingScreen.tsx   # Tela de carregamento progressivo exibida na entrada
    │
    ├── core/                   # Núcleo lógico e matemático, independente da interface
    │   ├── types/              # Contratos TypeScript que padronizam os dados do sistema
    │   ├── physics/            # Motor RK4, atmosfera ISA, guiamento ABM e satélites Thor
    │   └── telemetry/          # Cálculos auxiliares de leitura e máximos de voo
    │
    ├── data/                   # Base estática fictícia usada pela simulação
    │   ├── fictionalGeography.ts # Regiões, continentes e fronteiras imaginárias
    │   ├── terrainFeatures.ts    # Relevo e feições distribuídas de modo determinístico
    │   └── presets.ts            # Definição dos seis cenários prontos
    │
    ├── hooks/                  # Ponte reativa entre o núcleo matemático e as telas
    │   ├── useAssetPreloader.ts  # Prepara mapa, estrelas e arco inicial em etapas
    │   ├── useSimulationConfig.ts# Guarda escolhas de cenário, planeta e câmera
    │   └── useSimulationEngine.ts# Conduz o loop de animação contínuo em refs
    │
    └── features/               # Módulos correspondentes a cada seção do menu
        ├── simulator/          # Painel principal e renderizadores do Canvas
        │   └── canvas/         # Arquivos separados para 2.5D, Órbita, Perfil e Radar
        ├── scenarios/          # Galeria de missões pré-configuradas
        ├── builder/            # Editor de estágios e parâmetros do veículo
        ├── environment/        # Configuração planetária e atmosférica
        ├── charts/             # Visualização gráfica das curvas de telemetria
        ├── report/             # Síntese pós-voo e análise de dispersão
        ├── lab/                # Resumo teórico e testes de validação física
        └── docs/               # Leitor visual da arquitetura dentro da plataforma
```

Em síntese, o fluxo de funcionamento segue uma direção limpa e previsível: os dados iniciais partem de `src/data/`, passam pela preparação de `src/hooks/useAssetPreloader.ts` e alimentam o motor em `src/hooks/useSimulationEngine.ts`. Esse motor, por sua vez, recorre aos cálculos isolados de `src/core/physics/` e envia o estado atualizado tanto à área gráfica (`src/features/simulator/canvas/`) quanto às demais seções analíticas.

---

## 5. Documentação Complementar

Caso deseje aprofundar o estudo técnico após esta introdução, consulte os documentos reunidos na pasta `docs/`:

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Detalhamento estrutural e fluxo interno de execução.
- [`docs/PHYSICS_MODEL.md`](docs/PHYSICS_MODEL.md) — Formulação matemática do integrador RK4 e das forças envolvidas.
- [`docs/DEFENSE_FLOW.md`](docs/DEFENSE_FLOW.md) — Descrição da cadeia de detecção, interceptação ABM e retaliação orbital.

---

## 6. Execução Local

Por fim, se você pretender executar o projeto em seu próprio computador, basta assegurar-se de possuir o Node.js instalado e utilizar os comandos abaixo no terminal:

```bash
# Instala as dependências necessárias
npm install

# Inicia o ambiente de desenvolvimento
npm run dev

# Verifica a integridade dos tipos TypeScript
npm run lint

# Gera a versão otimizada para produção
npm run build
```

Esperamos que a sua primeira exploração pelo **Simulador Balístico Fictício** seja proveitosa, esclarecedora e fluida.
