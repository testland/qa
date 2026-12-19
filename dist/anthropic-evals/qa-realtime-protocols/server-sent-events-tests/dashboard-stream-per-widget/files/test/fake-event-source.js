export class FakeEventSource {
  static instances = [];
  constructor(url) {
    this.url = url;
    this.onmessage = null;
    FakeEventSource.instances.push(this);
  }
  emit(data) {
    this.onmessage?.({ data: JSON.stringify(data) });
  }
  close() {}
}
