import { Hono } from 'hono'
import { serveStatic } from 'hono/cloudflare-workers'

const app = new Hono()

// Allow service worker to control the root scope
app.use('/static/sw.js', async (c, next) => {
  await next()
  c.res.headers.set('Service-Worker-Allowed', '/')
  c.res.headers.set('Cache-Control', 'no-cache')
})

app.use('/static/*', serveStatic({ root: './' }))

app.get('/', (c) => {
  return c.html(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover"/>
  <title>SuperKids Preschool – School Management System</title>

  <!-- PWA manifest & theme -->
  <link rel="manifest" href="/static/manifest.json"/>
  <meta name="theme-color" content="#6366f1"/>
  <meta name="mobile-web-app-capable" content="yes"/>

  <!-- iOS PWA support -->
  <meta name="apple-mobile-web-app-capable" content="yes"/>
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"/>
  <meta name="apple-mobile-web-app-title" content="SuperKids"/>
  <link rel="apple-touch-icon" href="/static/school-logo.png"/>

  <link rel="icon" href="/static/logo.svg" type="image/svg+xml"/>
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

  <!-- Register PWA service worker -->
  <script>
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/static/sw.js', { scope: '/' })
          .catch(() => {});
      });
    }
  </script>
</body>
</html>`)
})

export default app
