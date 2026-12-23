# Modelo Físico e Numérico

O núcleo em `src/core/physics/` modela voos suborbitais fictícios com integração numérica **Runge-Kutta de 4ª ordem (RK4)**.

## Equações Principais

- **Gravitação esférica**: $g(r) = g_0 \cdot (R / r)^2$
- **Aceleração centrífuga**: $a_c = v_x^2 / r$
- **Arrasto aerodinâmico**: $F_d = \frac{1}{2} \rho(y) v_{\text{rel}}^2 C_d(M) A$
- **Energia cinética**: $E_k = \frac{1}{2} m v^2$
- **Linha de Kármán**: 100 km de altitude (fronteira entre atmosfera e espaço)

## Estabilidade Numérica

- Passos de integração limitados (`dt <= 0.04s`) via sub-stepping.
- Sanitização automática de `NaN` e `Infinity` em `systemSafety.ts`.
- Escala visual dinâmica no modo `2.5D` para que o arco balístico e o cinturão orbital fiquem sempre elevados e bem enquadrados acima dos territórios.
