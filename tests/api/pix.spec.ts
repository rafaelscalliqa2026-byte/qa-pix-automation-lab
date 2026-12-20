import { test, expect } from '@playwright/test';
test.beforeEach(async ({request}) => { expect((await request.post('/test/reset')).status()).toBe(200); });
test('API-01 | cria transferência e valida contrato e saldo', async ({request}) => {
  const response = await request.post('/api/pix', {headers:{'idempotency-key':'api-1'},data:{key:'destino@example.test',amount:1250}});
  expect(response.status()).toBe(201);
  expect(await response.json()).toEqual({id:expect.stringMatching(/^pix-/), key:'destino@example.test',amount:1250,status:'COMPLETED'});
  expect(await (await request.get('/api/account')).json()).toEqual({balance:248750,currency:'BRL'});
});
test('API-02 | chave inexistente e valor inválido', async ({request}) => {
  for (const [key,amount,status,code] of [
    ['ausente@example.test',100,404,'KEY_NOT_FOUND'],
    ['destino@example.test',0,400,'INVALID_AMOUNT'],
    ['destino@example.test',100001,422,'LIMIT_EXCEEDED']
  ] as const){
    const resp=await request.post('/api/pix',{headers:{'idempotency-key':'api-2'},data:{key,amount}});
    expect(resp.status()).toBe(status); expect(await resp.json()).toMatchObject({code});
  }
  expect(await (await request.get('/api/pix')).json()).toEqual([]);
});
test('API-03 | replay e conflito', async ({request}) => {
  const options={headers:{'idempotency-key':'api-3'},data:{key:'destino@example.test',amount:100}};
  const first=await request.post('/api/pix',options);
  const repeat=await request.post('/api/pix',options);
  expect(first.status()).toBe(201); expect(repeat.status()).toBe(200);
  expect(await repeat.json()).toEqual(await first.json());
  const conflict=await request.post('/api/pix',{...options,data:{...options.data,amount:200}});
  expect(conflict.status()).toBe(409);
  expect(await (await request.get('/api/account')).json()).toMatchObject({balance:249900});
});
test('API-04 | devolução e bloqueio de duplicidade', async ({request}) => {
  const created=await request.post('/api/pix',{headers:{'idempotency-key':'api-4'},data:{key:'empresa@example.test',amount:1000}});
  const {id}=await created.json(); const path='/api/pix/'+id+'/refund';
  expect(await (await request.post(path)).json()).toMatchObject({status:'REFUNDED'});
  expect((await request.post(path)).status()).toBe(409);
  expect(await (await request.get('/api/account')).json()).toMatchObject({balance:250000});
});
test('API-05 | JSON inválido e ausência de idempotência', async ({request}) => {
  expect((await request.post('/api/pix',{headers:{'content-type':'application/json'},data:'{'})).status()).toBe(400);
  const response=await request.post('/api/pix',{data:{key:'destino@example.test',amount:100}});
  expect(await response.json()).toMatchObject({code:'INVALID_IDEMPOTENCY_KEY'});
});
