# language: pt
Funcionalidade: Transferências e devoluções Pix simuladas
  Contexto:
    Dado que a conta fictícia possui saldo de R$ 2.500,00

  Cenário: Transferência válida
    Quando envio R$ 50,00 para uma chave cadastrada
    Então a transferência fica concluída
    E o saldo passa a ser R$ 2.450,00

  Cenário: Chave não cadastrada
    Quando envio R$ 10,00 para uma chave inexistente
    Então recebo a mensagem de chave não encontrada
    E o saldo permanece inalterado

  Cenário: Reprocessamento idempotente
    Dado que uma transferência de R$ 10,00 foi concluída
    Quando repito o mesmo pedido com a mesma chave de idempotência
    Então obtenho o mesmo identificador sem novo débito

  Cenário: Devolução integral
    Dado que uma transferência de R$ 50,00 foi concluída
    Quando solicito a devolução
    Então a transferência fica devolvida
    E o saldo retorna a R$ 2.500,00
