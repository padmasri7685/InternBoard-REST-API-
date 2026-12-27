const express = require('express');
const db = require('../db');

const router = express.Router();
const allowedFields = ['title', 'company', 'location', 'description', 'applicationUrl'];
const requiredFields = ['title', 'company', 'location', 'description'];
const fieldLimits = {
  title: 120,
  company: 120,
  location: 120,
  description: 5000
};

function isPositiveInteger(value) {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0;
}

function validateInternship(body) {
  const errors = [];

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { errors: ['The request body must be a JSON object.'] };
  }

  const unknownFields = Object.keys(body).filter((field) => !allowedFields.includes(field));
  if (unknownFields.length > 0) {
    errors.push(`Unknown field(s): ${unknownFields.join(', ')}.`);
  }

  for (const field of requiredFields) {
    if (body[field] === undefined || body[field] === null || body[field] === '') {
      errors.push(`${field} is required.`);
    }
  }

  for (const field of allowedFields) {
    const value = body[field];

    if (value === undefined) {
      continue;
    }

    if (field === 'applicationUrl') {
      if (value === null || value === '') {
        continue;
      }
      if (typeof value !== 'string') {
        errors.push('applicationUrl must be a URL string.');
        continue;
      }

      try {
        const url = new URL(value);
        if (url.protocol !== 'http:' && url.protocol !== 'https:') {
          errors.push('applicationUrl must use http or https.');
        }
      } catch {
        errors.push('applicationUrl must be a valid URL.');
      }
      continue;
    }

    if (typeof value !== 'string') {
      errors.push(`${field} must be a string.`);
      continue;
    }

    const trimmedValue = value.trim();
    if (!trimmedValue) {
      errors.push(`${field} cannot be empty.`);
    } else if (trimmedValue.length > fieldLimits[field]) {
      errors.push(`${field} must be ${fieldLimits[field]} characters or fewer.`);
    }
  }

  return { errors };
}

function toInternship(row) {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    location: row.location,
    description: row.description,
    applicationUrl: row.application_url,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function sendValidationError(res, errors) {
  return res.status(400).json({
    error: {
      code: 'validation_error',
      message: 'Please correct the invalid request data.',
      details: errors
    }
  });
}

router.get('/', (req, res) => {
  const rawPage = req.query.page === undefined ? '1' : req.query.page;
  const rawLimit = req.query.limit === undefined ? '10' : req.query.limit;

  if (
    typeof rawPage !== 'string' ||
    typeof rawLimit !== 'string' ||
    !isPositiveInteger(rawPage) ||
    !isPositiveInteger(rawLimit)
  ) {
    return sendValidationError(res, ['page and limit must be positive integers.']);
  }

  const page = Number(rawPage);
  const limit = Number(rawLimit);
  if (limit > 100) {
    return sendValidationError(res, ['limit must be 100 or fewer.']);
  }

  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(offset)) {
    return sendValidationError(res, ['The requested page is too large.']);
  }

  const total = db.prepare('SELECT COUNT(*) AS count FROM internships').get().count;
  const rows = db.prepare(`
    SELECT * FROM internships
    ORDER BY id DESC
    LIMIT ? OFFSET ?
  `).all(limit, offset);

  return res.json({
    data: rows.map(toInternship),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  });
});

router.get('/:id', (req, res) => {
  if (!isPositiveInteger(req.params.id)) {
    return sendValidationError(res, ['id must be a positive integer.']);
  }

  const row = db.prepare('SELECT * FROM internships WHERE id = ?').get(Number(req.params.id));
  if (!row) {
    return res.status(404).json({
      error: {
        code: 'internship_not_found',
        message: 'No internship was found with that id.'
      }
    });
  }

  return res.json({ data: toInternship(row) });
});

router.post('/', (req, res) => {
  const { errors } = validateInternship(req.body);
  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  const result = db.prepare(`
    INSERT INTO internships (title, company, location, description, application_url)
    VALUES (@title, @company, @location, @description, @applicationUrl)
  `).run({
    title: req.body.title.trim(),
    company: req.body.company.trim(),
    location: req.body.location.trim(),
    description: req.body.description.trim(),
    applicationUrl: req.body.applicationUrl ? req.body.applicationUrl.trim() : null
  });

  const created = db.prepare('SELECT * FROM internships WHERE id = ?').get(result.lastInsertRowid);
  return res.status(201).json({ data: toInternship(created) });
});

router.put('/:id', (req, res) => {
  if (!isPositiveInteger(req.params.id)) {
    return sendValidationError(res, ['id must be a positive integer.']);
  }

  const { errors } = validateInternship(req.body);
  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id FROM internships WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({
      error: {
        code: 'internship_not_found',
        message: 'No internship was found with that id.'
      }
    });
  }

  db.prepare(`
    UPDATE internships
    SET title = @title,
        company = @company,
        location = @location,
        description = @description,
        application_url = @applicationUrl,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = @id
  `).run({
    id,
    title: req.body.title.trim(),
    company: req.body.company.trim(),
    location: req.body.location.trim(),
    description: req.body.description.trim(),
    applicationUrl: req.body.applicationUrl ? req.body.applicationUrl.trim() : null
  });

  const updated = db.prepare('SELECT * FROM internships WHERE id = ?').get(id);
  return res.json({ data: toInternship(updated) });
});

router.delete('/:id', (req, res) => {
  if (!isPositiveInteger(req.params.id)) {
    return sendValidationError(res, ['id must be a positive integer.']);
  }

  const result = db.prepare('DELETE FROM internships WHERE id = ?').run(Number(req.params.id));
  if (result.changes === 0) {
    return res.status(404).json({
      error: {
        code: 'internship_not_found',
        message: 'No internship was found with that id.'
      }
    });
  }

  return res.status(204).send();
});

module.exports = router;
