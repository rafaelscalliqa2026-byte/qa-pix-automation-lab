# language: pt
Funcionalidade: Jornadas selecionadas do Pix em laboratório independente
  Contexto:
    Dado uma conta e um perfil de limites fictícios
    E um relógio de teste no horário de Brasília

  @LIM_02 @LIM_03 @LIM_04
  Cenário: Limite acumulado durante o período noturno
    Dado o limite noturno simulado de R$ 1.000,00 para recebedor PF
    Quando transfiro R$ 600,00 às 20:00
    E transfiro R$ 400,00 às 05:59 do dia seguinte
    Então uma nova transferência de R$ 0,01 deve ser recusada
    E nenhum débito adicional deve ocorrer

  @SAL_03 @SAL_04 @SAL_05
  Esquema do Cenário: Saldo negativo e crédito
    Dado uma conta com saldo negativo de R$ 5,00
    E um limite de crédito fictício de R$ 10,00
    Quando tento pagar <valor> com uso de crédito <autorizacao>
    Então o resultado deve ser <resultado>
    Exemplos:
      | valor   | autorizacao | resultado                  |
      | R$ 0,01 | desabilitado| INSUFFICIENT_FUNDS         |
      | R$ 5,00 | habilitado  | COMPLETED                  |
      | R$ 5,01 | habilitado  | INSUFFICIENT_FUNDS         |

  @DEV_01 @DEV_02 @DEV_03 @DEV_05
  Cenário: Devoluções parciais e limite do Pix
    Dado uma transferência de R$ 10,00
    Quando recebo devoluções de R$ 4,00 e R$ 6,00
    Então o saldo original deve ser restaurado
    Mas o limite de envio já consumido não deve ser recomposto
    E uma nova devolução deve ser recusada

  @AUT_03 @AUT_04 @AUT_06 @AUT_10
  Cenário: Autorização e pagamento recorrente simulado
    Dado uma autorização ativa para uma empresa fictícia
    E um valor máximo autorizado
    Quando uma cobrança válida é enviada e liquidada
    Então o reprocessamento do mesmo ciclo não deve duplicar pagamento
    E uma cobrança superior ao valor autorizado deve ser recusada
    E novas cobranças após cancelamento devem ser recusadas no modelo

  @OF_03 @OF_04 @OF_05 @OF_07 @OF_08
  Cenário: Open Finance com consentimento e limites
    Dado um consentimento válido com escopo de pagamento
    Quando uma iniciação sem redirecionamento supera o limite aplicável
    Então a iniciação deve ser recusada
    E uma nova iniciação após revogação ou expiração também deve ser recusada

  @MED_05 @MED_06 @MED_07
  Cenário: Recuperação parcial em fluxo de MED simplificado
    Dado uma transferência contestada por fraude
    Quando saldos fictícios de contas relacionadas são rastreados
    E a análise confirma a fraude com apenas parte do valor disponível
    Então a recuperação não deve superar os saldos bloqueados
    E o resultado deve registrar a devolução parcial

# Especificação documental, não é executada por Cucumber.
