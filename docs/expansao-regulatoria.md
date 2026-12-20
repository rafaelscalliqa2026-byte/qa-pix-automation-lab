# QA Pix Automation Lab — expansão de regras de negócio v2
Escopo: portfólio independente e fictício. Este laboratório seleciona situações relevantes das fontes públicas do BCB e usa configurações didáticas. Não reproduz sistemas, dados, políticas internas ou limites específicos de nenhuma instituição financeira, inclusive Crefisa. Não é certificação de aderência ao regulamento, nem simulação integral de SPI/DICT/Open Finance.

## Cobertura automatizada (casos novos)
| Quantidade | Grupo | Cobertura |
|---:|---|---|
| 11 | LIM | PF/PJ, dia/noite, horário limite 20h ou 22h, janela 06h, acumulado, períodos, limite de liquidação agendada independente |
| 9 | SAL | saldo zero, insuficiente, negativo, crédito autorizado e insuficiente, recomposição, validações, idempotência |
| 7 | DEV | devolução parcial/total, valor restante, idempotência, ausência de transação, limite não recomposto |
| 11 | AUT | autorização, destinatário, limite por autorização, ciclos, cancelamento simplificado, tentativa após recomposição, crédito opcional, limite independente |
| 9 | OF | consentimento, revogação, expiração, escopo, limite do consentimento e instituição, iniciação sem redirecionamento |
| 13 | MED | elegibilidade, fronteira de 80 dias simulada, rastreio/bloqueio, análise, recuperação parcial, devolução anterior, divergência e cancelamento |
| **60** | **Total** | testes unitários em Node/TypeScript |

## Rastreabilidade às fontes públicas (consulta em 19/12/2026)
- LIM/OF/DEV: [BCB – Limites de valor para transações Pix](https://bcb.gov.br/meubc/faqs/p/limites-de-valor-para-as-transacoes-pix). O teto noturno padrão de PF e o teto por transação sem redirecionamento em Open Finance são referências públicas. Os limites diurnos, PJ, agendados e automáticos do modelo são parâmetros fictícios, não valores impostos a todas as instituições. O relógio usa Brasília UTC-03:00; o modelo agrupa a noite iniciada às 20h ou 22h até 06h seguinte.
- AUT/SAL: [BCB – Pix Automático](https://www.bcb.gov.br/estabilidadefinanceira/pix-automatico) e [FAQ Pix Automático](https://www.bcb.gov.br/meubc/faqs/p/pix-automatico). O pagador configura autorização, valor máximo e opção de uso de crédito. O laboratório usa crédito fictício explícito e não autoriza saldo negativo por padrão; não representa um contrato de crédito real.
- OF: [BCB – Open Finance](https://www.bcb.gov.br/meubc/faqs/s/open-finance). A revogação de consentimento e o escopo são modelados como controles de iniciação. Fluxos de agendamento, OAuth/FAPI, identificação, assinatura e requisitos de certificação exigem implementação adicional.
- MED: [BCB – Mecanismo Especial de Devolução](https://www.bcb.gov.br/meubc/faqs/p/o-que-e-e-como-funciona-o-mecanismo-especial-de-devolucao-med) e [API DICT – Recuperação de valores](https://www.bcb.gov.br/content/estabilidadefinanceira/pix/API-DICT.html). O fluxo reproduz estados de maneira didática, sem chamadas reais, grafos de rede ou participação do DICT. Elegibilidade, prazos e devoluções são simplificados; o relógio de teste representa 80 dias como 80×24 horas e não substitui regras oficiais de contagem.

## Próximas fases (backlog, ainda não automatizado)
- Pix Automático: autorização por QR Code e oferta, consulta de pendentes, agendamento, notificação, remarcação, tentativas dentro das janelas, alteração de valor e cancelamento de instruções já agendadas conforme prazo aplicável.
- DICT: chave CPF/CNPJ/e-mail/celular/aleatória fictícia; cadastro, consulta, exclusão, titularidade, portabilidade, reivindicação, sincronização, controles de leitura e segurança conforme contrato público vigente.
- MED: participantes pagador/recebedor, notificações de infração, rastreamento com grafo real simulado, análise múltipla, prazos, contestação de devolução, bloqueio cautelar, marcações de fraude e comunicação ao cliente.
- Pix Saque/Troco: limites de transação e período, validação valor em espécie separado da compra, cancelamento e comprovante.
- Pix Agendado e Cobrança: criação, cancelamento, vencimento, dia não útil, QR Code, limites próprios, pagamento duplicado.
- Segurança: autenticação/autorização da API, assinatura, segredos fictícios, prevenção de abuso, auditoria e proteção de dados.
- API/E2E: expor módulos em endpoints do simulador, testar contratos com Playwright/Postman e jornadas web; teste de carga JMeter em ambiente autorizado.

Não há cobertura integral do regulamento nem conformidade alegada. Os testes da v2 são unitários de domínio, o Gherkin é documentação e não foi executado por Cucumber. Os testes de API/E2E existentes da v1 não foram substituídos.

## Execução
Aplique os quatro arquivos pela estrutura de pastas original, sem substituir os arquivos existentes do repositório.
Node 24: `node --test tests/unit/pix-regulatory-lab.test.ts`.
O comando original `npm run test:unit` já seleciona `tests/unit/*.test.ts`.
Em uma branch, execute `npm run lint`, `npm run typecheck`, `npm test` e confira o GitHub Actions antes de publicar na main.
