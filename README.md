# SIMULADOR BALÍSTICO FICTÍCIO & SISTEMA DE DEFESA AEROESPACIAL
## ARQUITETURA DE ENGENHARIA EM HIPERESCALA E MISSÃO CRÍTICA (DO-178C COMPLIANT SPECIFICATION)

---

## 1. VISÃO GERAL DA ARQUITETURA & PRINCIPIOS DE HIPERESCALA

Este repositório contém o **Simulador Balístico Fictício**, uma plataforma de simulação de física aeroespacial, orientação hipersônica e defesa antimíssil em tempo real. O sistema foi projetado sob os rigorosos princípios do **Tratado Arquitetural para Engenharia de Software em Hiperescala e Sistemas de Missão Crítica**.

```
                   ▲
                  / \     NÍVEL 4: INVARIANTES FORMALIZADOS DE DOMÍNIO
                 /   \    (Física Newtoniana, Tipos Imutáveis, Zero-Panic)
                /-----\   [Validação por Result<T,E> e Checksums FNV-1a]
               /       \
              /         \   NÍVEL 3: MOTORES DE TEMPO REAL & EVENT LOOP
             /           \  (Sub-stepping RK4, Acompanhamento de Câmera 60FPS)
            /-------------\ [Alocação Bounded em Ring Buffer O(1)]
           /               \
          /                 \   NÍVEL 2: FRONTEIRAS DE MÓDULOS DE DEFESA
         /                   \  (Bateria ABM Hit-to-Kill & Constelação Thor)
        /---------------------\ [Confinamento de Estado Celular]
       /                       \
      /                         \   NÍVEL 1: CANVAS RENDERER & INTERFACE
     /                           \  (Isocronismo, Projeção 2.5D, Zoom Focado)
    /-----------------------------\ [Simpatia Mecânica / Localidade Espacial]
```

---

## 2. BLINDAGEM DE SEGURANÇA E INVARIANTES DO SISTEMA (`systemSafety.ts`)

A camada de segurança (`/src/physics/systemSafety.ts`) garante determinismo numérico, imunidade contra corrupção de estado e gerenciamento de memória estaticamente delimitado:

### A. Validação Numérica e Execução Zero-Panic
* **Substituição de Exceções Lançadas:** Operações físicas utilizam o modelo monádico `Result<T, E>` (`Ok(value)` / `Err(error)`), eliminando *runtime panics* no caminho crítico de cálculo.
* **Sanitização Universal de Float:** Todas as entradas e saídas físicas passam pela rotina `sanitizeFloat`, garantindo que valores $NaN$, $\pm\infty$ ou estouros numéricos sejam contidos e substituídos por estados seguros em $O(1)$.
* **Invariantes Físicos Estritos:**
  * Massa Mínima Estrutural: $m_{\text{min}} = 0.1\text{ kg}$
  * Teto de Velocidade Planetária: $v_{\text{max}} = 30.000\text{ m/s}$
  * Limite de Carga Estrutural: $a_{\text{max}} = 250\text{ g}$

### B. Gestão Determinística de Memória via Bounded Ring Buffers
Para prevenir contaminação da memória *heap* e consumo ilimitado de RAM em execuções de longa duração, os históricos de telemetria (`telemetryHistory`, `interceptor.history`, `rod.history`) são mantidos através de **Bounded Ring Buffers** com limite rígido ($N \le 2000$). Quando a capacidade máxima é atingida, o sistema trunca o histórico intermediário mantendo os pontos críticos iniciais (fase de lançamento) e finais (fase de impacto/interceptação) intactos.

### C. Auditoria de Integridade Criptográfica de Telemetria
Cada ponto de telemetria gera um token de verificação (*checksum*) via hash in-memory FNV-1a. Qualquer mutação indevida ou corrupção de estado durante a transferência entre componentes é imediatamente identificada e rejeitada antes do processamento do quadro subsequente.

---

## 3. MODELO MATEMÁTICO E FÍSICA AERODINÂMICA

### A. Integrador Numérico RK4 (Runge-Kutta de 4ª Ordem)
A trajetória do projétil e dos interceptores é integrada numericamente resolvendo o sistema de equações diferenciais ordinárias:

$$k_1 = f(t_n, y_n)$$
$$k_2 = f\left(t_n + \frac{\Delta t}{2}, y_n + \frac{\Delta t}{2} k_1\right)$$
$$k_3 = f\left(t_n + \frac{\Delta t}{2}, y_n + \frac{\Delta t}{2} k_2\right)$$
$$k_4 = f(t_n + \Delta t, y_n + \Delta t k_3)$$
$$y_{n+1} = y_n + \frac{\Delta t}{6}(k_1 + 2k_2 + 2k_3 + k_4)$$

### B. Forças Atuantes
1. **Gravitação Esférica Newtoniana:** $g(r) = g_0 \left(\frac{R}{r}\right)^2$
2. **Aceleração Centrífuga Local:** $a_c = \frac{v_x^2}{r}$
3. **Arrasto Aerodinâmico Compressível:** $F_d = \frac{1}{2} \rho(y) v_{\text{rel}}^2 C_d(M) A$
4. **Efeito Coriolis:** $\mathbf{a}_{\text{coriolis}} = -2 (\mathbf{\Omega} \times \mathbf{v})$

---

## 4. SUBSISTEMAS DE DEFESA AEROESPACIAL E RETALIAÇÃO CINÉTICA

### A. Sistema Antimíssil (ABM - Anti-Ballistic Missile)
* **Engajamento Hipersônico:** Guiamento ativo proprocional em direção ao ponto futuro projetado do míssil atacante.
* **Critério Hit-to-Kill:** Destruição cinética confirmada quando a distância relativa $d \le d_{\text{letra}}$.
* **Destruição Mútua no Céu:** Ao ocorrer a interceptação no espaço aéreo defendido, o estado do míssil principal transiciona para `destruido`, abortando a trajetória ofensiva antes do toque ao solo.

### B. Bombardeio Cinético Orbital — Satélites Thor ("Varas de Deus")
* **Defesa de Retaliação Automática:** Quando o míssil adentra o espaço aéreo ou é interceptado, a constelação de satélites em órbita baixa LEO ($y \approx 350.000\text{ m}$) desacopla hastes de tungstênio puro ($m = 9.000\text{ kg}$).
* **Impacto Hipersônico:** As hastes atingem Mach 10+ na reentrada atmosférica, transferindo energia cinética puramente mecânica sem carga explosiva química:

$$E_k = \frac{1}{2} m v_{\text{impacto}}^2$$

---

## 5. GUIA DE EXECUÇÃO E COMPILAÇÃO

```bash
# Instalação de dependências
npm install

# Execução em ambiente de desenvolvimento (Porta 3000)
npm run dev

# Verificação de qualidade e verificação estática de tipos
npm run lint

# Compilação de produção
npm run build
```

---

*Aviso: Este software é um simulador acadêmico e educacional baseado em geografias e cenários fictícios.*
