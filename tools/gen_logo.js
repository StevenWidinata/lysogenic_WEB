// Generates static Lyso markup for the logo and favicon from js/mascot.js
// Run: node tools/gen_logo.js .   (then paste tools/logo-inner.svg.txt into the brand marks)
const fs = require("fs");
const path = require("path");
global.window = { matchMedia: () => ({ matches: false }) };
const root = process.argv[2];
eval(fs.readFileSync(path.join(root, "js/mascot.js"), "utf8"));
const L = window.Lyso;
// logo: tucked pose, spikes in, happy
const logoInner = L.svg({ R: 50, mode: "tuck", mood: "happy", retract: false });
fs.writeFileSync(path.join(root, "tools/logo-inner.svg.txt"), logoInner);
const fav = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-96 -104 192 192"><rect x="-96" y="-104" width="192" height="192" rx="44" fill="#1a0a14"/><g transform="translate(0 -6) scale(0.98)">${L.svg({ R: 50, mode: "tuck", mood: "happy" })}</g></svg>`;
fs.writeFileSync(path.join(root, "favicon.svg"), fav);
console.log("logo", logoInner.length, "favicon", fav.length);

// dizzy Lyso for the 404 page (static, since the CSP allows no inline script)
const dizzy = L.svg({ R: 50, mode: "crawl", mood: "dizzy", rot: -8 });
const p404 = path.join(root, "404.html");
let html = fs.readFileSync(p404, "utf8");
html = html.replace(/<!--lyso-->[\s\S]*?<!--\/lyso-->/, `<!--lyso--><svg class="lost-lyso" viewBox="${L.VIEW.crawl}" role="img" aria-label="Lyso looking dizzy">${dizzy}</svg><!--/lyso-->`);
fs.writeFileSync(p404, html);
console.log("404 updated");
