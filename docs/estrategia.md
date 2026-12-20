# Estratégia de qualidade
## Escopo
Validação de transferências de uma conta fictícia, chaves pré-cadastradas, saldo, limite por transação e devolução integral. Os valores são convenções do laboratório, não regras do Banco Central. Não se trata de homologação MED/DICT.
## Abordagem baseada em riscos
| Risco | Impacto | Mitigação |
|---|---|---|
| Débito duplicado | Crítico | Replay e conflito de idempotência |
| Saldo incorreto | Crítico | Aritmética em centavos, testes de débito e devolução |
| Pix para chave desconhecida | Alto | Validação e verificação de ausência de débito |
| Limite violado | Alto | Testes de fronteira e saldo insuficiente |
| Regressão de jornada | Alto | E2E da transferência e devolução |
## Rastreabilidade
| Cenário | Cobertura |
|---|---|
| Transferência e saldo | CT-01, API-01, E2E-01 |
| Limite e saldo insuficiente | CT-02, CT-03, API-02 |
| Idempotência | CT-04, CT-05, API-03 |
| Devolução | CT-06, API-04, E2E-01 |
| Entradas inválidas | CT-07, API-02, API-05, E2E-02 |

## Critérios de saída
Lint e typecheck aprovados; execução integral das suítes sem falhas; evidências Playwright disponíveis; revisão de riscos remanescentes. Não confundir quantidade de cenários com cobertura de código.
## Testes manuais adicionais
- Repetir uma transferência em outra sessão e verificar isolamento (não implementado).
- Avaliar responsividade, teclado e leitores de tela.
- Futuro: concorrência distribuída, autenticação, auditoria segura, persistência, contratos regulatórios e carga; requer arquitetura e ambientes adequados.
