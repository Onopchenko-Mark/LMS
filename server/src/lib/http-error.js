// Throw (or pass to next) to answer with `status` and `{message}`; see middleware/errors.js.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
