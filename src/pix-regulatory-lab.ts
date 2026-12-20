/**
 * Simulador didático de regras selecionadas do Pix. NÃO é uma implementação SPI/DICT,
 * nem certificação regulatória. Valores monetários são inteiros em centavos.
 */
export class RuleError extends Error {
  readonly code: string;
  constructor(code: string) { super(code); this.code = code; }
}
type Recipient = 'PF' | 'PJ';
type Mode = 'IMMEDIATE' | 'SCHEDULED' | 'AUTOMATIC' | 'OPEN_FINANCE';
type Profile = {
  pfDay: number; pfNight: number; pjDay: number;
  nightStart: 20 | 22; scheduledDay: number; autoDay: number;
  openFinanceDay: number; creditLimit: number;
};
const DEFAULTS: Profile = {
  pfDay: 300_000, pfNight: 100_000, pjDay: 500_000, nightStart: 20,
  scheduledDay: 250_000, autoDay: 200_000, openFinanceDay: 100_000, creditLimit: 0,
};
type Payment = {id: string; amount: number; refunded: number; mode: Mode; at: string};
type Authorization = {recipient: string; maxPayment: number; allowCredit: boolean; state: 'ACTIVE' | 'CANCELLED'};
type Consent = {maxPayment: number; expiresAt: string; purpose: 'PAYMENT' | 'DATA'; state: 'ACTIVE' | 'REVOKED'};
type Med = {paymentId: string; reason: 'FRAUD' | 'OPERATIONAL'; state: 'CREATED'|'TRACKED'|'AWAITING_ANALYSIS'|'ANALYSED'|'REFUNDING'|'COMPLETED'|'CANCELLED'; blocked: number; agreed?: boolean; recovered: number};
function requireRule(ok: unknown, code: string): asserts ok {
  if (!ok) throw new RuleError(code);
}
const money = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n > 0;
const nonnegative = (n: unknown): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
function instant(at: string) {
  requireRule(typeof at === 'string' && /(?:Z|[+-]\d\d:\d\d)$/.test(at) && Number.isFinite(Date.parse(at)), 'INVALID_TIMESTAMP');
  return Date.parse(at);
}
function brasilia(at: string) {
  const t = new Date(instant(at) - 3 * 3600_000); // horário fixo UTC-3 escolhido no lab
  return {day: t.toISOString().slice(0,10), hour: t.getUTCHours(), prevDay: new Date(t.getTime()-86_400_000).toISOString().slice(0,10)};
}
export class PixRegulatoryLab {
  readonly profile: Readonly<Profile>;
  #balance: number;
  #payments = new Map<string, Payment>();
  #requests = new Map<string, {fingerprint: string; paymentId: string}>();
  #refunds = new Map<string, {fingerprint: string; paymentId: string}>();
  #used = new Map<string, number>();
  #auth = new Map<string, Authorization>();
  #consents = new Map<string, Consent>();
  #cycles = new Map<string, {amount: number; paymentId: string}>();
  #meds = new Map<string, Med>();
  #medByPayment = new Map<string,string>();
  constructor(balance = 500_000, profile: Partial<Profile> = {}) {
    this.profile = Object.freeze({...DEFAULTS, ...profile});
    requireRule(Number.isSafeInteger(balance), 'INVALID_BALANCE');
    for (const [key,value] of Object.entries(this.profile))
      requireRule(key === 'nightStart' ? [20,22].includes(value) : nonnegative(value), 'INVALID_PROFILE');
    this.#balance = balance;
  }
  get balance() { return this.#balance; }
  get creditAvailable() { return Math.max(0, this.profile.creditLimit - Math.max(0, -this.#balance)); }
  payments() { return [...this.#payments.values()].map(p=>({...p})); }
  topUp(amount: number) { requireRule(money(amount), 'INVALID_AMOUNT'); requireRule(Number.isSafeInteger(this.#balance+amount),'INVALID_BALANCE'); this.#balance += amount; }
  #payment(id: string) { const p=this.#payments.get(id); if(!p) throw new RuleError('PAYMENT_NOT_FOUND'); return p; }
  #usage(at: string, recipient: Recipient, mode: Mode, noRedirect: boolean): [string, number][] {
    const {day, hour, prevDay} = brasilia(at);
    const p=this.profile;
    if(mode==='AUTOMATIC') return [[`auto:${day}`,p.autoDay]];
    if(mode==='SCHEDULED') return [[`scheduled:${day}`,p.scheduledDay]];
    const night=hour>=p.nightStart || hour<6;
    const bucket = recipient==='PJ' ? [`pj:${day}`,p.pjDay] as [string,number] :
      night ? [`pf:night:${hour<6?prevDay:day}`,p.pfNight] as [string,number] :
      [`pf:day:${day}`,p.pfDay] as [string,number];
    return mode==='OPEN_FINANCE' ? [bucket,[`of:${day}`,p.openFinanceDay],...(noRedirect ? [[`of-single`,50_000] as [string,number]]:[])] : [bucket];
  }
  #pay(input: {recipient: Recipient; amount: number; at: string; requestId: string; mode: Mode; allowCredit?: boolean; noRedirect?: boolean; reference?: string}) {
    const {recipient,amount,at,requestId,mode,allowCredit=false,noRedirect=false,reference=''}=input;
    requireRule(['PF','PJ'].includes(recipient),'INVALID_RECIPIENT');
    requireRule(money(amount),'INVALID_AMOUNT');
    requireRule(typeof requestId==='string' && requestId.trim().length>0,'INVALID_IDEMPOTENCY_KEY');
    const timestamp=instant(at);
    const fingerprint=JSON.stringify([recipient,amount,timestamp,mode,allowCredit,noRedirect,reference]);
    const old=this.#requests.get(requestId);
    if(old) {
      requireRule(old.fingerprint===fingerprint,'IDEMPOTENCY_CONFLICT');
      return {...this.#payment(old.paymentId)};
    }
    const usage=this.#usage(at,recipient,mode,noRedirect);
    for (const [bucket,limit] of usage)
      requireRule(amount+(bucket==='of-single'?0:this.#used.get(bucket)??0)<=limit,'LIMIT_EXCEEDED');
    const available=allowCredit ? this.#balance+this.profile.creditLimit : this.#balance;
    requireRule(amount<=available,'INSUFFICIENT_FUNDS');
    const payment={id:`v2-${this.#payments.size+1}`,amount,refunded:0,mode,at};
    this.#balance-=amount;
    for(const [bucket] of usage) if(bucket!=='of-single') this.#used.set(bucket,(this.#used.get(bucket)??0)+amount);
    this.#payments.set(payment.id,payment);
    this.#requests.set(requestId,{fingerprint,paymentId:payment.id});
    return {...payment};
  }
  send(input: {recipient: Recipient; amount: number; at: string; requestId: string; allowCredit?: boolean}) {
    return this.#pay({...input,mode:'IMMEDIATE'});
  }
  settleScheduled(input: {recipient: Recipient; amount: number; at: string; requestId: string}) {
    // Modelo de liquidação, sem implementação de criação/agendamento e calendário.
    return this.#pay({...input,mode:'SCHEDULED'});
  }
  refund(paymentId: string, amount: number, requestId: string) {
    requireRule(money(amount),'INVALID_AMOUNT');
    requireRule(typeof requestId==='string'&&requestId.trim().length>0,'INVALID_IDEMPOTENCY_KEY');
    const p=this.#payment(paymentId);
    const fingerprint=JSON.stringify([paymentId,amount]);
    const old=this.#refunds.get(requestId);
    if(old) { requireRule(old.fingerprint===fingerprint,'IDEMPOTENCY_CONFLICT'); return {...p}; }
    requireRule(amount<=p.amount-p.refunded,'REFUND_EXCEEDS_PAYMENT');
    requireRule(Number.isSafeInteger(this.#balance+amount),'INVALID_BALANCE');
    p.refunded+=amount;
    this.#balance+=amount;
    this.#refunds.set(requestId,{fingerprint,paymentId});
    return {...p}; // A devolução não recompõe os limites de envio.
  }
  authorizeAutomatic(id: string, recipient: string, maxPayment: number, allowCredit = false) {
    requireRule(id.trim() && recipient.trim() && money(maxPayment),'INVALID_AUTHORIZATION');
    requireRule(!this.#auth.has(id),'AUTHORIZATION_EXISTS');
    this.#auth.set(id,{recipient,maxPayment,allowCredit,state:'ACTIVE'});
  }
  cancelAutomatic(id: string) {
    const auth=this.#auth.get(id); if(!auth) throw new RuleError('AUTHORIZATION_NOT_FOUND');
    auth.state='CANCELLED';
  }
  executeAutomatic(id: string, recipient: string, cycle: string, amount: number, at: string) {
    const auth=this.#auth.get(id);
    if(!auth) throw new RuleError('AUTHORIZATION_NOT_FOUND');
    requireRule(cycle.trim(),'INVALID_CYCLE');
    requireRule(recipient===auth.recipient,'RECIPIENT_MISMATCH');
    requireRule(money(amount),'INVALID_AMOUNT');
    const key=JSON.stringify([id,cycle]);
    const old=this.#cycles.get(key);
    if(old) { requireRule(old.amount===amount,'CYCLE_ALREADY_PAID'); return {...this.#payment(old.paymentId)}; }
    requireRule(auth.state==='ACTIVE','AUTHORIZATION_INACTIVE');
    requireRule(amount<=auth.maxPayment,'AUTHORIZATION_LIMIT_EXCEEDED');
    const payment=this.#pay({recipient:'PJ',amount,at,requestId:'auto:'+key,mode:'AUTOMATIC',allowCredit:auth.allowCredit,reference:id});
    this.#cycles.set(key,{amount,paymentId:payment.id});
    return payment;
  }
  grantConsent(id: string, purpose: Consent['purpose'], maxPayment: number, expiresAt: string) {
    requireRule(id.trim() && ['PAYMENT','DATA'].includes(purpose) && money(maxPayment),'INVALID_CONSENT');
    instant(expiresAt);
    requireRule(!this.#consents.has(id),'CONSENT_EXISTS');
    this.#consents.set(id,{purpose,maxPayment,expiresAt,state:'ACTIVE'});
  }
  revokeConsent(id: string) { const c=this.#consents.get(id); if(!c) throw new RuleError('CONSENT_NOT_FOUND'); c.state='REVOKED'; }
  initiateOpenFinance(id: string, input: {recipient: Recipient; amount: number; at: string; requestId: string; noRedirect?: boolean}) {
    const c=this.#consents.get(id); if(!c) throw new RuleError('CONSENT_NOT_FOUND');
    requireRule(c.state==='ACTIVE','CONSENT_REVOKED');
    requireRule(instant(input.at)<instant(c.expiresAt),'CONSENT_EXPIRED');
    requireRule(c.purpose==='PAYMENT','CONSENT_SCOPE_INVALID');
    requireRule(money(input.amount),'INVALID_AMOUNT');
    requireRule(input.amount<=c.maxPayment,'CONSENT_LIMIT_EXCEEDED');
    return this.#pay({...input,mode:'OPEN_FINANCE',reference:id});
  }
  createMed(id: string, paymentId: string, reason: string, requestedAt: string) {
    requireRule(id.trim(),'INVALID_CASE_ID');
    requireRule(reason==='FRAUD'||reason==='OPERATIONAL','MED_INELIGIBLE_REASON');
    const payment=this.#payment(paymentId);
    const age=instant(requestedAt)-instant(payment.at);
    requireRule(age>=0,'INVALID_MED_DATE');
    if(reason==='FRAUD') requireRule(age<=80*86_400_000,'MED_EXPIRED');
    requireRule(payment.refunded<payment.amount,'NOTHING_TO_RECOVER');
    requireRule(!this.#meds.has(id)&&!this.#medByPayment.has(paymentId),'MED_ALREADY_EXISTS');
    this.#meds.set(id,{paymentId,reason,state:'CREATED',blocked:0,recovered:0});
    this.#medByPayment.set(paymentId,id);
  }
  #med(id: string) { const c=this.#meds.get(id); if(!c) throw new RuleError('MED_NOT_FOUND'); return c; }
  medStatus(id: string) { return {...this.#med(id)}; }
  trackMed(id: string) { const c=this.#med(id); requireRule(c.state==='CREATED','INVALID_MED_STATE'); c.state='TRACKED'; }
  blockMed(id: string, availableBalances: number[]) {
    const c=this.#med(id); requireRule(c.state==='TRACKED','INVALID_MED_STATE');
    requireRule(availableBalances.every(nonnegative),'INVALID_AMOUNT');
    const p=this.#payment(c.paymentId);
    c.blocked=Math.min(p.amount-p.refunded,availableBalances.reduce((a,b)=>a+b,0));
    c.state='AWAITING_ANALYSIS';
  }
  analyzeMed(id: string, agreed: boolean) {
    const c=this.#med(id); requireRule(c.state==='AWAITING_ANALYSIS','INVALID_MED_STATE');
    c.agreed=agreed; c.state='ANALYSED';
    if(!agreed) c.blocked=0;
  }
  recoverMed(id: string, amount: number) {
    const c=this.#med(id); requireRule(c.state==='ANALYSED'||c.state==='REFUNDING','INVALID_MED_STATE');
    requireRule(c.agreed,'MED_DISAGREED');
    requireRule(money(amount) && amount<=c.blocked-c.recovered,'RECOVERY_LIMIT_EXCEEDED');
    this.refund(c.paymentId,amount,`med:${id}:${c.recovered}`);
    c.recovered+=amount; c.state='REFUNDING';
  }
  completeMed(id: string) { const c=this.#med(id); requireRule(c.state==='ANALYSED'||c.state==='REFUNDING','INVALID_MED_STATE'); c.state='COMPLETED'; }
  cancelMed(id: string) { const c=this.#med(id); requireRule(['CREATED','TRACKED','AWAITING_ANALYSIS','ANALYSED'].includes(c.state),'INVALID_MED_STATE'); c.blocked=0; c.state='CANCELLED'; }
}
