// What our web push client throws when a push service doesn't answer 201.
export class PushServiceError extends Error {
  constructor(statusCode, headers = {}, body = '') {
    super(`push service answered ${statusCode}`);
    this.statusCode = statusCode;
    this.headers = headers;
    this.body = body;
  }
}
