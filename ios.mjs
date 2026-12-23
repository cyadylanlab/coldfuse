// First run: creates the Xcode project, icons and game settings. Later runs: just syncs.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const run = c => execSync(c, { stdio: 'inherit' });
if (!existsSync('ios')) run('npx cap add ios'); run('npx cap sync ios');
run('npx capacitor-assets generate --ios --assetPath assets --iconBackgroundColor "#0a0e12" --splashBackgroundColor "#05080b" --splashBackgroundColorDark "#05080b"');
const p = 'ios/App/App/Info.plist'; let s = readFileSync(p, 'utf8');
const add = (k, v) => { if (!s.includes(`<key>${k}</key>`)) s = s.replace(/<\/dict>\s*<\/plist>/, `\t<key>${k}</key>\n\t${v}\n</dict>\n</plist>`); };
add('UIStatusBarHidden', '<true/>'); add('UIRequiresFullScreen', '<true/>'); add('ITSAppUsesNonExemptEncryption', '<false/>'); add('LSApplicationCategoryType', '<string>public.app-category.action-games</string>'); add('CADisableMinimumFrameDurationOnPhone', '<true/>');
s = s.replace(/(<key>UIViewControllerBasedStatusBarAppearance<\/key>\s*)<true\/>/, '$1<false/>'); writeFileSync(p, s); console.log('iPhone project ready');
