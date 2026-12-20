# QA Pix Automation Lab — v2.0

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Playwright](https://img.shields.io/badge/Playwright-E2E%20%26%20API-2EAD33) ![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white) ![GitHub Actions](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)

Laboratório de portfólio de **Rafael Scalli | QA Sênior**, inspirado em experiências de qualidade de software no setor bancário e financeiro, com foco em Pix, automação, APIs e IA aplicada ao QA.

> Projeto independente e fictício. Não utiliza código, dados, credenciais, infraestrutura ou políticas internas de instituições financeiras, nem representa certificação de conformidade com as regras do Banco Central.

## Novidades da v2.0

60 novos testes unitários de domínio baseados em situações selecionadas de regras públicas do BCB e parâmetros bancários simulados. A versão anterior permanece preservada.

| Área | Novos testes |
|---|---:|
| Limites diurnos/noturnos, PF/PJ e agendados | 11 |
| Saldo, crédito autorizado, saldo negativo e idempotência | 9 |
| Devoluções parciais e integrais | 7 |
| Pix Automático: autorizações, cancelamentos e limites | 11 |
| Open Finance: consentimento, escopo, revogação e limites | 9 |
| MED 2.0: elegibilidade, rastreio/bloqueio e recuperação simulada | 13 |
| **Total de novos testes** | **60** |

- [Código do simulador regulatório](src/pix-regulatory-lab.ts)
- [Testes unitários](tests/unit/pix-regulatory-lab.test.ts)
- [Cenários BDD](features/pix-regulatorio.feature)
- [Matriz de cobertura, fontes públicas e backlog](docs/expansao-regulatoria.md)

## Objetivo

Demonstrar QA baseado em riscos, combinando testes unitários, API REST, jornada web ponta a ponta, BDD e análise assistida por IA. A aplicação original contempla transferências para chaves fictícias, validação em centavos, limites simulados, saldo, idempotência e devolução integral. A v2 amplia o domínio em um módulo separado, sem expô-lo ainda por API ou interface.

## Tecnologias

- Node.js 24 e TypeScript — sistema sob teste em memória
- Playwright — API e E2E (Chromium)
- Node Test Runner — testes unitários
- ESLint e TypeScript — qualidade estática
- Gherkin — especificações comportamentais documentadas
- Postman — coleção de requisições
- GitHub Actions — pipeline de validação

## Como executar

Pré-requisitos: Node.js 24+, npm e Git.

~~~bash
npm ci
npx playwright install chromium
npm run lint
npm run typecheck
npm test
~~~

Para executar a demonstração web:

~~~bash
npm start
# Abra http://127.0.0.1:3000
~~~

Use a chave fictícia `destino@example.test`. Saldo inicial: R$ 2.500. O estado se perde ao reiniciar. Pare a demonstração antes de rodar Playwright para liberar a porta 3000.

| Comando | Uso |
|---|---|
| `npm run test:unit` | Regras de negócio |
| `npm run test:api` | Contrato e comportamento HTTP |
| `npm run test:e2e` | Jornada web |
| `npm run report` | Relatório HTML Playwright |

## Estratégia de testes

| Camada | Cenários |
|---|---:|
| Unitária | 67 |
| API REST (v1) | 5 |
| E2E browser (v1) | 2 |
| **Total automatizado** | **74** |

Validação local da v2: **67/67 testes unitários aprovados**, lint e typecheck aprovados. A v1 já tinha 14/14 testes aprovados, inclusive em CI. Consulte as [execuções atuais do GitHub Actions](https://github.com/rafaelscalliqa2026-byte/qa-pix-automation-lab/actions) para o resultado da suíte completa.

Veja também a [estratégia e matriz de riscos da v1](docs/estrategia.md), [BDD original](features/pix.feature), [coleção Postman](postman/pix.collection.json) e [prompts de IA](ai/prompts-qa.md). O Gherkin documenta o comportamento; não é uma suíte Cucumber executável.

## Estrutura

~~~text
src/                    # Aplicação e serviço Pix simulado
tests/unit/             # Regras de negócio
tests/api/              # Contratos e erros HTTP
tests/e2e/              # Jornadas web
features/               # Cenários Gherkin
docs/                   # Estratégia, riscos e rastreabilidade
ai/                     # Prompts de apoio ao QA
postman/                # Coleção REST manual
.github/workflows/      # Esteira CI
.github/ISSUE_TEMPLATE/ # Defeitos e colaboração
~~~

## CI/CD

O workflow executa em pushes e pull requests de main: dependências, lint, verificação de tipos, testes unitários, API e E2E, com relatório HTML como artefato.

## Próximas etapas

DICT (chaves, portabilidade, reivindicação e sincronização), Pix Saque/Troco, Pix Cobrança, agendamento, antifraude, ampliação de API/E2E e testes de segurança. Veja o [backlog detalhado](docs/expansao-regulatoria.md).

## Contribuição

Abra uma issue com passos, esperado e observado. Crie uma branch para a mudança, execute os quality gates e envie um pull request seguindo o template.

## Limitações

Laboratório local, sem autenticação, persistência, integração bancária real ou validação regulatória integral. O endpoint de reset só é ativado em NODE_ENV=test. A IA não acessa dados nem é chamada automaticamente.
