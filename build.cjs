const fs = require('node:fs')
const path = require('node:path')
const assets = {
  "0.jpg": "0.jpg",
  "0.mp4": "0.mp4",
  "1.jpg": "1.jpg",
  "1.mp4": "1.mp4",
  "2.jpg": "2.jpg",
  "2.mp4": "2.mp4",
  "admin.html": "admin/index.html",
  "app.js": "app.js",
  "brand.html": "brand/index.html",
  "brief.css": "brief.css",
  "brief.js": "brief.js",
  "cont.css": "cont.css",
  "cont.html": "cont.html",
  "cont.js": "cont.js",
  "creator.html": "creator/index.html",
  "engine.js": "engine.js",
  "Baloo2700.ttf": "fonts/Baloo2700.ttf",
  "Baloo2800.ttf": "fonts/Baloo2800.ttf",
  "Nunito500.ttf": "fonts/Nunito500.ttf",
  "Nunito600.ttf": "fonts/Nunito600.ttf",
  "Nunito700.ttf": "fonts/Nunito700.ttf",
  "Nunito800.ttf": "fonts/Nunito800.ttf",
  "baloo2.txt": "fonts/baloo2.txt",
  "nunito.txt": "fonts/nunito.txt",
  "index.html": "index.html",
  "ledger.js": "ledger.js",
  "media.webp": "media.webp",
  "orbit.css": "orbit.css",
  "roles.css": "roles.css",
  "roles.js": "roles.js",
  "studio.css": "studio.css",
  "studio.html": "studio.html",
  "studio.js": "studio.js",
  "studio.webp": "studio.webp",
  "style.css": "style.css"
}
for(const [file,route] of Object.entries(assets)){
 const to=path.join('public',route)
 fs.mkdirSync(path.dirname(to),{recursive:true})
 fs.copyFileSync(file,to)
}
