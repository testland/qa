'use strict';
const { EventEmitter } = require('node:events');

class Jobs extends EventEmitter {
  constructor() {
    super();
    this.jobs = new Map();
  }
  create(id) {
    this.jobs.set(id, { id, progress: 0, state: 'running', file: null });
  }
  get(id) {
    return this.jobs.get(id);
  }
  progress(id, pct) {
    const job = this.jobs.get(id);
    job.progress = pct;
    this.emit(`progress:${id}`, job);
  }
  finish(id, file) {
    const job = this.jobs.get(id);
    Object.assign(job, { state: 'done', progress: 100, file });
    this.emit(`done:${id}`, job);
  }
}

module.exports = { Jobs };
