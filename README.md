# QA Pix Automation Lab

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) ![Playwright](https://img.shields.io/badge/Playwright-E2E%20%26%20API-2EAD33) ![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white) ![GitHub Actions](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)

Laboratório de portfólio de **Rafael Scalli | QA Sênior**, inspirado em experiências de qualidade de software no setor bancário e financeiro, com foco em Pix, automação, APIs e IA aplicada ao QA.

> Projeto independente e fictício. Não utiliza código, dados, credenciais ou infraestrutura de instituições financeiras, nem representa conformidade com requisitos do Banco Central.

## Índice
- [Objetivo](#objetivo)
- [Tecnologias](#tecnologias)
- [Como executar](#como-executar)
- [Estratégia de testes](#estratégia-de-testes)
- [Estrutura](#estrutura)
- [CI/CD](#cicd)
- [Contribuição](#contribuição)

## Objetivo
Demonstrar uma abordagem de QA baseada em riscos, combinando testes unitários, testes de API REST, jornada web ponta a ponta, BDD e análise assistida por IA.

Funcionalidades: transferência para chaves fictícias, validação monetária em centavos, limite simulado de R$ 1.000 por transação, saldo, idempotência de envio e devolução integral única.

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

```bash
npm ci
npx playwright install chromium
npm run lint
npm run typecheck
npm test
```

Para executar a demonstração web:
```bash
npm start
# Abra http://127.0.0.1:3000
```

Use a chave fictícia `destino@example.test`. Saldo inicial: R$ 2.500. O estado se perde ao reiniciar. Pare a demonstração antes de rodar Playwright para liberar a porta 3000.

| Comando | Uso |
|---|---|
| `npm run test:unit` | Regras de negócio |
| `npm run test:api` | Contrato e comportamento HTTP |
| `npm run test:e2e` | Jornada web |
| `npm run report` | Relatório HTML Playwright após executar a suíte |

## Estratégia de testes
| Camada | Cenários |
|---|---:|
| Unitária | 7 |
| API REST | 5 |
| E2E browser | 2 |
| Total automatizado | 14 |

Resultado local: **14/14 testes aprovados**, lint e typecheck aprovados. O primeiro workflow do GitHub Actions também concluiu com sucesso e disponibilizou o relatório Playwright: [ver execução e artefato](https://github.com/rafaelscalliqa2026-byte/qa-pix-automation-lab/actions/runs/50558061491).

Veja a [estratégia e matriz de riscos](docs/estrategia.md), [cenários BDD](features/pix.feature), [coleção Postman](postman/pix.collection.json) e [prompts de IA](ai/prompts-qa.md). O Gherkin documenta o comportamento; não é uma suíte Cucumber executável.

## Estrutura
```text
src/                    # Aplicação e serviço Pix simulado
tests/unit/             # Regras de negócio
tests/api/              # Contratos e erros HTTP
tests/e2e/              # Jornadas web
features/               # Cenários Gherkin
docs/                   # Estratégia e riscos
ai/                     # Prompts de apoio ao QA
postman/                # Coleção REST manual
.github/workflows/      # Esteira CI
.github/ISSUE_TEMPLATE/ # Defeitos e colaboração
```

## CI/CD
O workflow executa em pushes e pull requests de main: dependências, lint, verificação de tipos, testes unitários, de API e E2E, com publicação de relatório HTML como artefato.

## Contribuição
Abra uma issue com passos, esperado e observado. Crie uma branch para a mudança, execute os quality gates e envie um pull request seguindo o template.

## Limitações
Laboratório local, sem autenticação, persistência, integração bancária real ou validação regulatória. O endpoint de reset só é ativado em NODE_ENV=test. A IA não acessa dados nem é chamada automaticamente.
