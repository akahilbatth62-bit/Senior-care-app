/**
 * An Error that carries an HTTP status code.
 * Controllers `throw new ApiError(404, 'Booking not found')` and the central error
 * handler turns it into a JSON response. WHY? One consistent error format for the client.
 */
class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }

  static badRequest(msg = 'Bad request', details) {
    return new ApiError(400, msg, details);
  }
  static unauthorized(msg = 'Please log in to continue') {
    return new ApiError(401, msg);
  }
  static forbidden(msg = 'You do not have permission to do this') {
    return new ApiError(403, msg);
  }
  static notFound(msg = 'Not found') {
    return new ApiError(404, msg);
  }
  static conflict(msg = 'Conflict') {
    return new ApiError(409, msg);
  }
}

module.exports = ApiError;
