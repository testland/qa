'use strict';

class FakePsp {
  constructor() {
    this.charges = [];
    this.refunds = [];
    this.failures = [];
  }

  // Queue an error for the next call to `path`; the call is rejected and nothing is recorded.
  failNext(path, status = 503) {
    this.failures.push({ path, status });
  }

  async post(path, body) {
    const i = this.failures.findIndex((f) => f.path === path);
    if (i >= 0) {
      const { status } = this.failures.splice(i, 1)[0];
      throw Object.assign(new Error(`PSP ${status}`), { status });
    }
    if (path === '/charges') {
      const id = `ch_${this.charges.length + 1}`;
      this.charges.push({ id, ...body });
      return { id };
    }
    if (path === '/refunds') {
      this.refunds.push({ ...body });
      return { id: `re_${this.refunds.length}` };
    }
    throw new Error(`unexpected path ${path}`);
  }
}

class FakeShipping {
  constructor({ fail = false } = {}) {
    this.fail = fail;
  }

  async create(orderId) {
    if (this.fail) throw new Error('carrier unavailable');
    return `sh-${orderId}`;
  }
}

module.exports = { FakePsp, FakeShipping };
