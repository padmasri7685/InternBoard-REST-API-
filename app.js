const express = require('express');
const cors = require('cors');
const internshipsRouter = require('./routes/internships');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/internships', internshipsRouter);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
