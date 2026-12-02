// Throw (or pass to next) to answer with `status` and `{message}`; see middleware/errors.js.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// For .catch() on a write: a duplicate-key error on a unique title index (a request that lost a
// race the pre-check could not see) becomes `error`; anything else passes through.
export const duplicateTitleAs = (error) => (err) => {
  throw err.code === 11000 && err.keyPattern?.title ? error : err;
};
