// Writes update.css: the version number, a short note and each file's fingerprint (SRI sha384).
// A copy of LINKUP reads it without running it, and later loads only files that match these fingerprints.
const fs = require('fs'), crypto = require('crypto');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
if (!/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(pkg.version)) throw new Error('version must look like 1.2.3');
const tag = process.env.GITHUB_REF_NAME;
if (tag && tag !== 'v' + pkg.version) throw new Error(`tag ${tag} does not match package.json ${pkg.version}`);
const app = fs.readFileSync('app/app.js', 'utf8');
if (!app.includes(`const VERSION = '${pkg.version}'`)) throw new Error('app/app.js VERSION does not match package.json');
const sri = f => 'sha384-' + crypto.createHash('sha384').update(fs.readFileSync(f)).digest('base64');
const notes = fs.readFileSync('UPDATE_NOTES.txt', 'utf8').split('\n')[0].replace(/["'\\<>{};]/g, '').trim().slice(0, 280);
const css = `/* LINKUP update manifest. Read by LINKUP, never applied. */
.linkup-update-manifest{--v:"${pkg.version}";--notes:"${notes}";--js:"${sri('app/app.js')}";--css:"${sri('app/app.css')}";--tree:"${sri('app/tree.js')}"}
`;
fs.writeFileSync('update.css', css);
console.log(css);
