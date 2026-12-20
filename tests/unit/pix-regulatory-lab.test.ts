import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PixRegulatoryLab } from '../../src/pix-regulatory-lab.ts';
const day='2026-12-19T10:00:00-03:00';
const night='2026-12-19T20:00:00-03:00';
const nextDawn='2026-12-20T05:59:59-03:00';
const nextDay='2026-12-20T06:00:00-03:00';
const send=(p:PixRegulatoryLab,amount:number,at=day,requestId='a',recipient:'PF'|'PJ'='PF',allowCredit=false)=>p.send({recipient,amount,at,requestId,allowCredit});
const fail=(fn:()=>unknown,code:string)=>assert.throws(fn,{code});

// Limites e horários (Bacen FAQ de limites; perfil de risco diurno fictício).
test('LIM-01 | 19:59:59 ainda pertence ao período diurno',()=>{const p=new PixRegulatoryLab();send(p,150000,'2026-12-19T19:59:59-03:00');});
test('LIM-02 | 20:00 já aplica o limite noturno',()=>{const p=new PixRegulatoryLab();fail(()=>send(p,100001,night),'LIMIT_EXCEEDED');assert.equal(p.balance,500000);});
test('LIM-03 | valor exato do teto noturno permitido',()=>{const p=new PixRegulatoryLab();send(p,100000,night);assert.equal(p.balance,400000);});
test('LIM-04 | limite noturno acumulado entre meia-noite e 06h',()=>{const p=new PixRegulatoryLab();send(p,60000,night);send(p,40000,nextDawn,'b');fail(()=>send(p,1,nextDawn,'c'),'LIMIT_EXCEEDED');});
test('LIM-05 | 06:00 abre nova janela diurna',()=>{const p=new PixRegulatoryLab();send(p,100000,nextDawn);send(p,200000,nextDay,'b');});
test('LIM-06 | janela noturna configurável para 22h',()=>{const p=new PixRegulatoryLab(500000,{nightStart:22});send(p,150000,'2026-12-19T21:59:59-03:00');fail(()=>send(p,100001,'2026-12-19T22:00:00-03:00','b'),'LIMIT_EXCEEDED');});
test('LIM-07 | PJ tem limite diário independente de PF',()=>{const p=new PixRegulatoryLab();send(p,100000,night);send(p,200000,night,'b','PJ');assert.equal(p.balance,200000);});
test('LIM-08 | limite diurno institucional fictício é acumulado',()=>{const p=new PixRegulatoryLab(500000,{pfDay:20000});send(p,12000);fail(()=>send(p,8001,day,'b'),'LIMIT_EXCEEDED');assert.equal(p.payments().length,1);});
test('LIM-09 | limite PJ diário acumula e reinicia no dia seguinte',()=>{const p=new PixRegulatoryLab(500000,{pjDay:1000});send(p,1000,day,'a','PJ');fail(()=>send(p,1,night,'b','PJ'),'LIMIT_EXCEEDED');send(p,1000,nextDay,'c','PJ');});
test('LIM-10 | agendado liquida em limite próprio, separado do imediato',()=>{const p=new PixRegulatoryLab(600000,{pfDay:1000,scheduledDay:2000});send(p,1000);p.settleScheduled({recipient:'PF',amount:2000,at:day,requestId:'s'});fail(()=>p.settleScheduled({recipient:'PF',amount:1,at:day,requestId:'t'}),'LIMIT_EXCEEDED');});

// Saldo, crédito e idempotência.
test('SAL-01 | saldo exato é debitado até zero',()=>{const p=new PixRegulatoryLab(100);send(p,100);assert.equal(p.balance,0);});
test('SAL-02 | saldo zero recusa sem alteração',()=>{const p=new PixRegulatoryLab(0);fail(()=>send(p,1),'INSUFFICIENT_FUNDS');assert.equal(p.payments().length,0);});
test('SAL-03 | saldo negativo sem autorização de crédito recusa',()=>{const p=new PixRegulatoryLab(-500,{creditLimit:1000});fail(()=>send(p,1),'INSUFFICIENT_FUNDS');assert.equal(p.balance,-500);});
test('SAL-04 | pagamento com crédito habilitado respeita limite disponível',()=>{const p=new PixRegulatoryLab(-500,{creditLimit:1000});send(p,500,day,'a','PF',true);assert.equal(p.balance,-1000);assert.equal(p.creditAvailable,0);});
test('SAL-05 | crédito habilitado mas insuficiente recusa atomicamente',()=>{const p=new PixRegulatoryLab(-500,{creditLimit:1000});fail(()=>send(p,501,day,'a','PF',true),'INSUFFICIENT_FUNDS');assert.equal(p.balance,-500);assert.equal(p.payments().length,0);});
test('SAL-06 | recomposição de saldo permite nova tentativa de pagamento',()=>{const p=new PixRegulatoryLab(0);fail(()=>send(p,100),'INSUFFICIENT_FUNDS');p.topUp(100);send(p,100);assert.equal(p.balance,0);});
test('SAL-07 | requisição repetida não debita duas vezes',()=>{const p=new PixRegulatoryLab(1000);const a=send(p,100);assert.deepEqual(send(p,100),a);assert.equal(p.balance,900);});
test('SAL-08 | chave idempotente com novo valor é conflito',()=>{const p=new PixRegulatoryLab();send(p,100);fail(()=>send(p,101),'IDEMPOTENCY_CONFLICT');});
test('SAL-09 | valores inválidos não geram lançamentos',()=>{const p=new PixRegulatoryLab();for(const n of [0,-1,1.1,Infinity,NaN,Number.MAX_SAFE_INTEGER+1]) fail(()=>send(p,n),'INVALID_AMOUNT');assert.equal(p.payments().length,0);});

// Devolução ordinária.
test('DEV-01 | devolução parcial restaura só parcela',()=>{const p=new PixRegulatoryLab(1000);const x=send(p,1000);assert.equal(p.refund(x.id,400,'r').refunded,400);assert.equal(p.balance,400);});
test('DEV-02 | duas parciais completam o valor original',()=>{const p=new PixRegulatoryLab(1000);const x=send(p,1000);p.refund(x.id,400,'r1');assert.equal(p.refund(x.id,600,'r2').refunded,1000);assert.equal(p.balance,1000);});
test('DEV-03 | devolução superior ao restante é recusada',()=>{const p=new PixRegulatoryLab();const x=send(p,100);p.refund(x.id,90,'r1');fail(()=>p.refund(x.id,11,'r2'),'REFUND_EXCEEDS_PAYMENT');});
test('DEV-04 | retry idempotente de devolução não duplica crédito',()=>{const p=new PixRegulatoryLab(100);const x=send(p,100);p.refund(x.id,50,'r');p.refund(x.id,50,'r');assert.equal(p.balance,50);});
test('DEV-05 | devolução não recompõe limite de transferências',()=>{const p=new PixRegulatoryLab();const x=send(p,100000,night);p.refund(x.id,100000,'r');fail(()=>send(p,1,night,'b'),'LIMIT_EXCEEDED');});
test('DEV-06 | devolução de transação inexistente é recusada',()=>{const p=new PixRegulatoryLab();fail(()=>p.refund('missing',1,'r'),'PAYMENT_NOT_FOUND');});

// Pix Automático.
test('AUT-01 | autorização válida permite pagamento recorrente',()=>{const p=new PixRegulatoryLab();p.authorizeAutomatic('a','empresa.test',1000);assert.equal(p.executeAutomatic('a','empresa.test','2026-12',1000,day).mode,'AUTOMATIC');});
test('AUT-02 | ausência de autorização impede nova cobrança',()=>{const p=new PixRegulatoryLab();fail(()=>p.executeAutomatic('a','empresa.test','c',1,day),'AUTHORIZATION_NOT_FOUND');});
test('AUT-03 | autorização cancelada não permite novo ciclo no modelo',()=>{const p=new PixRegulatoryLab();p.authorizeAutomatic('a','empresa.test',1000);p.cancelAutomatic('a');fail(()=>p.executeAutomatic('a','empresa.test','c',1,day),'AUTHORIZATION_INACTIVE');});
test('AUT-04 | valor superior ao máximo autorizado rejeita cobrança',()=>{const p=new PixRegulatoryLab();p.authorizeAutomatic('a','empresa.test',1000);fail(()=>p.executeAutomatic('a','empresa.test','c',1001,day),'AUTHORIZATION_LIMIT_EXCEEDED');});
test('AUT-05 | recebedor divergente rejeita cobrança',()=>{const p=new PixRegulatoryLab();p.authorizeAutomatic('a','empresa.test',1000);fail(()=>p.executeAutomatic('a','outra.test','c',1,day),'RECIPIENT_MISMATCH');});
test('AUT-06 | reprocessamento do mesmo ciclo não duplica pagamento',()=>{const p=new PixRegulatoryLab(1500);p.authorizeAutomatic('a','empresa.test',1000);const x=p.executeAutomatic('a','empresa.test','c',1000,day);assert.deepEqual(p.executeAutomatic('a','empresa.test','c',1000,day),x);assert.equal(p.balance,500);});
test('AUT-07 | valor divergente em ciclo já pago não duplica débito',()=>{const p=new PixRegulatoryLab();p.authorizeAutomatic('a','empresa.test',1000);p.executeAutomatic('a','empresa.test','c',100,day);fail(()=>p.executeAutomatic('a','empresa.test','c',200,day),'CYCLE_ALREADY_PAID');});
test('AUT-08 | saldo insuficiente e crédito desabilitado recusam cobrança',()=>{const p=new PixRegulatoryLab(50,{creditLimit:500});p.authorizeAutomatic('a','empresa.test',100,false);fail(()=>p.executeAutomatic('a','empresa.test','c',100,day),'INSUFFICIENT_FUNDS');});
test('AUT-09 | crédito autorizado na recorrência liquida dentro do limite',()=>{const p=new PixRegulatoryLab(0,{creditLimit:100});p.authorizeAutomatic('a','empresa.test',100,true);p.executeAutomatic('a','empresa.test','c',100,day);assert.equal(p.balance,-100);});
test('AUT-10 | nova tentativa após recomposição do saldo não duplica',()=>{const p=new PixRegulatoryLab(0);p.authorizeAutomatic('a','empresa.test',100);fail(()=>p.executeAutomatic('a','empresa.test','c',100,day),'INSUFFICIENT_FUNDS');p.topUp(100);p.executeAutomatic('a','empresa.test','c',100,day);assert.equal(p.payments().length,1);});
test('AUT-11 | limite diário automático independente do imediato',()=>{const p=new PixRegulatoryLab(500000,{pfDay:100,autoDay:200});send(p,100);p.authorizeAutomatic('a','empresa.test',200);p.executeAutomatic('a','empresa.test','c',200,day);fail(()=>p.executeAutomatic('a','empresa.test','d',1,day),'LIMIT_EXCEEDED');});

// Open Finance, consentimento e iniciação de pagamentos.
const consent=(p:PixRegulatoryLab,purpose:'PAYMENT'|'DATA'='PAYMENT',max=100000)=>p.grantConsent('c',purpose,max,'2026-12-20T00:00:00-03:00');
const initiate=(p:PixRegulatoryLab,amount:number,at=day,noRedirect=false,id='a')=>p.initiateOpenFinance('c',{recipient:'PF',amount,at,requestId:id,noRedirect});
test('OF-01 | autorização ativa com escopo de pagamento',()=>{const p=new PixRegulatoryLab();consent(p);assert.equal(initiate(p,100).mode,'OPEN_FINANCE');});
test('OF-02 | iniciação sem consentimento é recusada',()=>{const p=new PixRegulatoryLab();fail(()=>initiate(p,100),'CONSENT_NOT_FOUND');});
test('OF-03 | consentimento revogado bloqueia iniciação',()=>{const p=new PixRegulatoryLab();consent(p);p.revokeConsent('c');fail(()=>initiate(p,100),'CONSENT_REVOKED');});
test('OF-04 | consentimento expirado na fronteira da validade',()=>{const p=new PixRegulatoryLab();consent(p);fail(()=>initiate(p,100,'2026-12-20T00:00:00-03:00'),'CONSENT_EXPIRED');});
test('OF-05 | consentimento de dados não autoriza pagamento',()=>{const p=new PixRegulatoryLab();consent(p,'DATA');fail(()=>initiate(p,100),'CONSENT_SCOPE_INVALID');});
test('OF-06 | valor superior ao definido no consentimento recusa',()=>{const p=new PixRegulatoryLab();consent(p,'PAYMENT',100);fail(()=>initiate(p,101),'CONSENT_LIMIT_EXCEEDED');});
test('OF-07 | sem redirecionamento: R$500 inclusivo e acima recusado',()=>{const p=new PixRegulatoryLab(500000,{openFinanceDay:200000});consent(p);initiate(p,50000,day,true);fail(()=>initiate(p,50001,day,true,'b'),'LIMIT_EXCEEDED');});
test('OF-08 | prevalece limite institucional menor e consumo do Pix imediato',()=>{const p=new PixRegulatoryLab(500000,{pfDay:50000,openFinanceDay:80000});consent(p);send(p,30000);fail(()=>initiate(p,20001,day,false,'of'),'LIMIT_EXCEEDED');initiate(p,20000,day,false,'of2');});
test('OF-09 | limite diário Open Finance menor que limite Pix',()=>{const p=new PixRegulatoryLab(500000,{openFinanceDay:100});consent(p);initiate(p,100);fail(()=>initiate(p,1,day,false,'b'),'LIMIT_EXCEEDED');});

// MED 2.0: fluxo reduzido de rastreio, análise e recuperação.
const dispute=(p:PixRegulatoryLab,amount=1000)=>{const x=send(p,amount);p.createMed('m',x.id,'FRAUD',day);return x;};
test('MED-01 | denúncia de fraude cria recuperação de valores',()=>{const p=new PixRegulatoryLab();dispute(p);assert.equal(p.medStatus('m').state,'CREATED');});
test('MED-02 | desacordo comercial não é elegível no modelo',()=>{const p=new PixRegulatoryLab();const x=send(p,100);fail(()=>p.createMed('m',x.id,'COMMERCIAL_DISPUTE',day),'MED_INELIGIBLE_REASON');});
test('MED-03 | erro do próprio pagador não é elegível no modelo',()=>{const p=new PixRegulatoryLab();const x=send(p,100);fail(()=>p.createMed('m',x.id,'WRONG_RECIPIENT',day),'MED_INELIGIBLE_REASON');});
test('MED-04 | solicitação por fraude após 80 dias é recusada',()=>{const p=new PixRegulatoryLab();const x=send(p,100);fail(()=>p.createMed('m',x.id,'FRAUD','2027-03-10T10:00:01-03:00'),'MED_EXPIRED');});
test('MED-05 | rastreamento de múltiplos saldos limita bloqueio ao valor original',()=>{const p=new PixRegulatoryLab();dispute(p);p.trackMed('m');p.blockMed('m',[700,800]);assert.equal(p.medStatus('m').blocked,1000);});
test('MED-06 | recuperação parcial com saldo distribuído insuficiente',()=>{const p=new PixRegulatoryLab(1000);dispute(p);p.trackMed('m');p.blockMed('m',[200,100]);p.analyzeMed('m',true);p.recoverMed('m',300);p.completeMed('m');assert.equal(p.balance,300);assert.equal(p.medStatus('m').state,'COMPLETED');});
test('MED-07 | divergência na análise desbloqueia e impede recuperação',()=>{const p=new PixRegulatoryLab(1000);dispute(p);p.trackMed('m');p.blockMed('m',[1000]);p.analyzeMed('m',false);assert.equal(p.medStatus('m').blocked,0);fail(()=>p.recoverMed('m',1),'MED_DISAGREED');});
test('MED-08 | não recupera antes do rastreamento e análise',()=>{const p=new PixRegulatoryLab();dispute(p);fail(()=>p.recoverMed('m',100),'INVALID_MED_STATE');});
test('MED-09 | recuperação não ultrapassa saldo bloqueado',()=>{const p=new PixRegulatoryLab();dispute(p);p.trackMed('m');p.blockMed('m',[50]);p.analyzeMed('m',true);fail(()=>p.recoverMed('m',51),'RECOVERY_LIMIT_EXCEEDED');});
test('MED-10 | cancelamento libera bloqueio simulado',()=>{const p=new PixRegulatoryLab();dispute(p);p.trackMed('m');p.blockMed('m',[50]);p.cancelMed('m');assert.equal(p.medStatus('m').blocked,0);assert.equal(p.medStatus('m').state,'CANCELLED');});
test('MED-11 | devolução prévia limita recuperação ao valor restante',()=>{const p=new PixRegulatoryLab();const x=send(p,1000);p.refund(x.id,600,'r');p.createMed('m',x.id,'FRAUD',day);p.trackMed('m');p.blockMed('m',[1000]);assert.equal(p.medStatus('m').blocked,400);});
test('MED-12 | duplicidade de caso sobre mesma transação é evitada no laboratório',()=>{const p=new PixRegulatoryLab();const x=dispute(p);fail(()=>p.createMed('m2',x.id,'FRAUD',day),'MED_ALREADY_EXISTS');});

// Verificações adicionais de fronteira e separação dos controles.
test('LIM-11 | rejeição noturna não consome saldo nem limite',()=>{const p=new PixRegulatoryLab();fail(()=>send(p,100001,night),'LIMIT_EXCEEDED');send(p,100000,night,'b');assert.equal(p.balance,400000);});
test('MED-13 | exatamente 80 dias é elegível no relógio simulado',()=>{const p=new PixRegulatoryLab();const x=send(p,100);const at=new Date(Date.parse(day)+80*86400000).toISOString();p.createMed('m',x.id,'FRAUD',at);assert.equal(p.medStatus('m').state,'CREATED');});
test('DEV-07 | mesma chave de devolução com outro valor é conflito',()=>{const p=new PixRegulatoryLab();const x=send(p,100);p.refund(x.id,10,'r');fail(()=>p.refund(x.id,20,'r'),'IDEMPOTENCY_CONFLICT');});
