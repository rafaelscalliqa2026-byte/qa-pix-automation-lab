export class PixError extends Error {
  code: string;
  status: number;
  constructor(code: string, status: number, message: string) {
    super(message);
    this.code = code;
    this.status = status;
  }
}
export interface Transfer {
  id: string;
  key: string;
  amount: number;
  status: 'COMPLETED' | 'REFUNDED';
}
export const DEMO_LIMIT = 100_000;
export const INITIAL_BALANCE = 250_000;
export const DEMO_KEYS = ['destino@example.test', 'empresa@example.test'];
export class PixService {
  balance = INITIAL_BALANCE;
  private transfers = new Map<string, Transfer>();
  private requests = new Map<string, { fingerprint: string; id: string }>();
  private sequence = 0;
  list() { return [...this.transfers.values()].map(t => ({ ...t })); }
  send(key: unknown, amount: unknown, requestId: string | undefined) {
    if (!requestId?.trim() || requestId.length > 128)
      throw new PixError('INVALID_IDEMPOTENCY_KEY', 400, 'Informe uma chave de idempotência válida.');
    if (typeof key !== 'string' || !DEMO_KEYS.includes(key))
      throw new PixError('KEY_NOT_FOUND', 404, 'Chave Pix não encontrada.');
    if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount <= 0)
      throw new PixError('INVALID_AMOUNT', 400, 'Valor deve ser inteiro positivo em centavos.');
    const fingerprint = JSON.stringify([key, amount]);
    const previous = this.requests.get(requestId);
    if (previous) {
      if (previous.fingerprint !== fingerprint)
        throw new PixError('IDEMPOTENCY_CONFLICT', 409, 'Chave de idempotência já utilizada.');
      return { transfer: { ...this.transfers.get(previous.id)! }, replay: true };
    }
    if (amount > DEMO_LIMIT) throw new PixError('LIMIT_EXCEEDED', 422, 'Limite por transação excedido.');
    if (amount > this.balance) throw new PixError('INSUFFICIENT_FUNDS', 422, 'Saldo insuficiente.');
    const transfer: Transfer = { id: 'pix-' + ++this.sequence, key, amount, status: 'COMPLETED' };
    this.balance -= amount;
    this.transfers.set(transfer.id, transfer);
    this.requests.set(requestId, { fingerprint, id: transfer.id });
    return { transfer: { ...transfer }, replay: false };
  }
  refund(id: string) {
    const transfer = this.transfers.get(id);
    if (!transfer) throw new PixError('TRANSFER_NOT_FOUND', 404, 'Transferência não encontrada.');
    if (transfer.status === 'REFUNDED') throw new PixError('ALREADY_REFUNDED', 409, 'Transferência já devolvida.');
    transfer.status = 'REFUNDED';
    this.balance += transfer.amount;
    return { ...transfer };
  }
}
