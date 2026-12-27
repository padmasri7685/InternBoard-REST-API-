function notFound(req, res) {
  res.status(404).json({
    error: {
      code: 'route_not_found',
      message: `No route exists for ${req.method} ${req.originalUrl}.`
    }
  });
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: 'invalid_json',
        message: 'The request body must contain valid JSON.'
      }
    });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      error: {
        code: 'payload_too_large',
        message: 'The request body must be no larger than 1 MB.'
      }
    });
  }

  console.error(err);
  return res.status(500).json({
    error: {
      code: 'internal_server_error',
      message: 'An unexpected error occurred.'
    }
  });
}

module.exports = { notFound, errorHandler };
