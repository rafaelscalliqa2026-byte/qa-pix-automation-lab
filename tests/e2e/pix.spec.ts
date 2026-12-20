import { test, expect } from '@playwright/test';
test.beforeEach(async ({request,page}) => {
  expect((await request.post('/test/reset')).ok()).toBeTruthy();
  await page.goto('/');
});
test('E2E-01 | realiza Pix, confere histórico e devolve', async ({page}) => {
  await expect(page.locator('#balance')).toContainText('2.500,00');
  await page.getByLabel('Chave Pix').fill('destino@example.test');
  await page.getByLabel('Valor (R$)').fill('50.00');
  await page.getByRole('button',{name:'Enviar Pix'}).click();
  await expect(page.getByRole('status')).toContainText('enviado com sucesso');
  await expect(page.locator('#balance')).toContainText('2.450,00');
  await expect(page.getByRole('listitem')).toContainText('Concluído');
  await page.getByRole('button',{name:'Devolver'}).click();
  await expect(page.getByRole('status')).toContainText('devolvido com sucesso');
  await expect(page.getByRole('listitem')).toContainText('Devolvido');
  await expect(page.locator('#balance')).toContainText('2.500,00');
});
test('E2E-02 | rejeita chave inexistente sem debitar saldo', async ({page}) => {
  await page.getByLabel('Chave Pix').fill('inexistente@example.test');
  await page.getByLabel('Valor (R$)').fill('10');
  await page.getByRole('button',{name:'Enviar Pix'}).click();
  await expect(page.getByRole('status')).toContainText('Chave Pix não encontrada');
  await expect(page.locator('#balance')).toContainText('2.500,00');
  await expect(page.getByRole('listitem')).toHaveCount(0);
});
