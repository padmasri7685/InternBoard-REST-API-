# Internship Board API

A beginner-friendly REST API for creating and managing internship listings. It is built with Node.js, Express, and SQLite.

## Requirements

- Node.js 20 or newer
- npm

## Run the project

```bash
npm install
npm run dev
```

The API will be available at `http://localhost:3000`. Run `npm start` to start it without watch mode. The SQLite database is created automatically at `data/internships.db` the first time the server starts. Set `DATABASE_PATH` to use a different database file, or set `PORT` to choose another port.

## Internship fields

Every internship needs `title`, `company`, `location`, and `description`. `applicationUrl` is optional and must be a valid HTTP or HTTPS URL when supplied.

Example request body:

```json
{
  "title": "Software Engineering Intern",
  "company": "Example Company",
  "location": "Remote",
  "description": "Help build and test web applications.",
  "applicationUrl": "https://example.com/jobs/intern"
}
```

## API endpoints

| Method | Path | What it does |
| --- | --- | --- |
| `GET` | `/api/health` | Check that the server is running |
| `GET` | `/api/internships?page=1&limit=10` | List internships, newest first |
| `GET` | `/api/internships/:id` | Get one internship |
| `POST` | `/api/internships` | Create an internship |
| `PUT` | `/api/internships/:id` | Replace an internship (send all required fields) |
| `DELETE` | `/api/internships/:id` | Delete an internship |

Pagination starts at page 1. The default limit is 10, and the maximum is 100. A list response includes `data` and `pagination`, which reports the current page, page size, total records, and total pages.

Successful reads and writes return JSON with a `data` property, except deletion, which returns `204 No Content`. Errors use the same shape:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Please correct the invalid request data.",
    "details": ["title cannot be empty."]
  }
}
```

Invalid inputs return `400`, missing internship IDs return `404`, and unexpected server errors return `500`.

## Try it with curl

Create a listing:

```bash
curl -X POST http://localhost:3000/api/internships \
  -H "Content-Type: application/json" \
  -d "{\"title\":\"Software Engineering Intern\",\"company\":\"Example Company\",\"location\":\"Remote\",\"description\":\"Help build web applications.\"}"
```

List the first 10 listings:

```bash
curl "http://localhost:3000/api/internships?page=1&limit=10"
```

## Project layout

```text
src/
  app.js                    Express setup and middleware
  server.js                 Starts the HTTP server
  db.js                     Opens SQLite and creates the table
  middleware/
    errorHandler.js         Consistent errors for failed requests
  routes/
    internships.js          Internship validation and CRUD endpoints
data/                       Created automatically for the SQLite database
```

## How it works (in simple terms)

- **`server.js`** starts the web server and chooses the port. It also closes the database cleanly when the process stops.
- **`app.js`** configures Express. CORS lets browser-based frontends call the API, and JSON middleware reads JSON request bodies.
- **`db.js`** opens the SQLite file and creates the internships table if it does not exist yet. SQLite keeps the data between server restarts.
- **`routes/internships.js`** contains the API endpoints. It checks incoming values, uses prepared SQL statements to safely read or change records, and sends JSON responses.
- **`middleware/errorHandler.js`** converts unknown routes and request-parsing problems into predictable JSON error responses.

To add an internship, the API validates the JSON, saves the fields in SQLite, and returns the new record with status `201`. The other endpoints look up, replace, list, or remove rows by their database ID. For the list endpoint, `page` and `limit` determine which slice of records SQLite returns.
