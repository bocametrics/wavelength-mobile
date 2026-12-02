import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const spec=JSON.parse(fs.readFileSync(new URL('../native/patches/local-notifications-8.3.1.json',import.meta.url),'utf8'));
const args=process.argv.slice(2);
if(args.length && (args.length!==2 || args[0]!=='--root'))throw Error('Usage: patch-local-notifications.mjs [--root OWNED_INSTALL_ROOT]');
const root=fs.realpathSync(args.length?args[1]:fileURLToPath(new URL('..',import.meta.url)));
// Never mutate dependencies borrowed from another checkout via symlink.
const dependency=fs.realpathSync(path.join(root,'node_modules',spec.package));
const dependencyBoundary=path.join(root,'node_modules')+path.sep;
if(!dependency.startsWith(dependencyBoundary))throw Error('Refusing dependency outside owned node_modules boundary (symlink)');
const packageJson=JSON.parse(fs.readFileSync(path.join(dependency,'package.json'),'utf8'));
if(packageJson.version!==spec.version)throw Error('Unsupported local-notifications version: '+packageJson.version);
const file=path.join(dependency,spec.source);
if(!fs.realpathSync(file).startsWith(dependency+path.sep))throw Error('Refusing source symlink outside dependency');
const hash=s=>createHash('sha256').update(s).digest('hex');
let source=fs.readFileSync(file,'utf8');
if(hash(source)===spec.afterSha256){console.log('LocalNotifications 8.3.1 already patched: '+spec.afterSha256);process.exit(0);}
if(hash(source)!==spec.beforeSha256)throw Error('Unsupported Swift source hash; review pinned patch before upgrading');
for(const {before,after}of spec.replacements){if(source.split(before).length!==2)throw Error('Nonunique patch context');source=source.replace(before,after);}
if(hash(source)!==spec.afterSha256)throw Error('Patched source hash mismatch');
fs.writeFileSync(file,source);
console.log('LocalNotifications 8.3.1 patched: '+spec.afterSha256);
