const app = require('./app');

const port = Number(process.env.PORT) || 3000;
const server = app.listen(port, () => {
  console.log(`Internship Board API is running at http://localhost:${port}`);
});

function shutDown() {
  server.close(() => {
    require('./db').close();
    process.exit(0);
  });
}

process.on('SIGINT', shutDown);
process.on('SIGTERM', shutDown);
