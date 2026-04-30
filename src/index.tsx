import { Hono } from 'hono'
import { serveStatic } from 'hono/cloudflare-workers'

const app = new Hono()

app.use('/static/*', serveStatic({ root: './' }))

app.get('/', (c) => {
  return c.html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>SuperKids Preschool – School Management System</title>
  <link rel="icon" href="/static/logo.svg" type="image/svg+xml"/>
  <link rel="apple-touch-icon" href="/static/logo.svg"/>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.4.0/css/all.min.css"/>
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet"/>
  <link rel="stylesheet" href="/static/style.css"/>
</head>
<body>
  <div id="app"></div>

  <!-- Load order matters: data → app router → admin panel → management → parent portal -->
  <script src="/static/data.js"></script>
  <script src="/static/app.js"></script>
  <script src="/static/admin.js"></script>
  <script src="/static/management.js"></script>
  <script src="/static/parent.js"></script>
</body>
</html>`)
})

export default app
