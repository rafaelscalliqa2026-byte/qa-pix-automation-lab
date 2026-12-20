import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { PixError, PixService } from './pix.ts';

let service = new PixService();
async function readJson(req: IncomingMessage) {
  let body = '';
  for await (const chunk of req) {
    body += chunk.toString();
    if (body.length > 16_384) throw new PixError('PAYLOAD_TOO_LARGE', 413, 'Payload muito grande.');
  }
  try {
    const value: unknown = JSON.parse(body);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
    return value as Record<string, unknown>;
  } catch { throw new PixError('INVALID_JSON', 400, 'JSON inválido.'); }
}
function json(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'});
  res.end(JSON.stringify(data));
}
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url ?? '/', 'http://localhost').pathname;
    if (req.method === 'GET' && path === '/') {
      res.writeHead(200, {'content-type': 'text/html; charset=utf-8'});
      res.end(await readFile(new URL('./index.html', import.meta.url)));
    } else if (req.method === 'GET' && path === '/health') json(res, 200, {status: 'ok'});
    else if (req.method === 'GET' && path === '/api/account')
      json(res, 200, {balance: service.balance, currency: 'BRL'});
    else if (req.method === 'GET' && path === '/api/pix') json(res, 200, service.list());
    else if (req.method === 'POST' && path === '/api/pix') {
      const body = await readJson(req);
      const key = req.headers['idempotency-key'];
      const result = service.send(body.key, body.amount, typeof key === 'string' ? key : undefined);
      json(res, result.replay ? 200 : 201, result.transfer);
    } else if (req.method === 'POST' && /^\/api\/pix\/[^/]+\/refund$/.test(path))
      json(res, 200, service.refund(path.split('/')[3]));
    else if (req.method === 'POST' && path === '/test/reset' && process.env.NODE_ENV === 'test') {
      // Reset somente no ambiente de testes; recria o estado encerrando a instância lógica.
      service = new PixService();
      json(res, 200, {status: 'reset'});
    } else json(res, 404, {code: 'NOT_FOUND', message: 'Rota não encontrada.'});
  } catch (error) {
    if (error instanceof PixError) json(res, error.status, {code: error.code, message: error.message});
    else json(res, 500, {code: 'INTERNAL_ERROR', message: 'Erro inesperado.'});
  }
});
server.listen(Number(process.env.PORT ?? 3000), '127.0.0.1', () => console.log('Pix Lab disponível em http://127.0.0.1:' + (process.env.PORT ?? 3000)));
