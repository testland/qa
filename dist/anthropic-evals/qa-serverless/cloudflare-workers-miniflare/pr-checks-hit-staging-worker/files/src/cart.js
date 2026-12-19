import { DurableObject } from 'cloudflare:workers';

export class Cart extends DurableObject {
  async list() {
    return (await this.ctx.storage.get('items')) ?? {};
  }

  async add(sku, qty = 1) {
    const items = await this.list();
    items[sku] = (items[sku] ?? 0) + qty;
    await this.ctx.storage.put('items', items);
    return items;
  }

  async remove(sku) {
    const items = await this.list();
    delete items[sku];
    await this.ctx.storage.put('items', items);
    return items;
  }
}
