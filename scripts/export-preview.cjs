// Build a self-contained demo from the same components as the Next.js site.
// Run from the project root. No .env file or database connection is loaded.
const fs = require("node:fs");
const path = require("node:path");
const root = process.cwd();
const es = require("esbuild");
const file = path.join(root, "out", "Rockstar-Sales-Universe.html");
const source = f => fs.readFileSync(f, "utf8");
const licenses = [
    "public/fonts/anton-license.txt", "public/fonts/geist-license.txt",
    "node_modules/react/LICENSE", "node_modules/react-dom/LICENSE",
    "node_modules/lucide-react/LICENSE", "node_modules/alasql/LICENSE"
].filter(f => fs.existsSync(f)).map(f => f + "\n" + source(f)).join("\n\n");
const assets = {};
for (const d of ['covers', 'games', 'logos', 'brandmarks', 'platforms', 'fallbacks']) {
    for (const f of fs.readdirSync('public/images/' + d)) {
        let k = "/images/" + d + "/" + f;
        if (!/\.(svg|jpg|webp|png|jpeg)$/i.test(k))
            continue;
        const ext = k.split(".").at(-1);
        const mime = ({ svg: "svg+xml", jpg: "jpeg" })[ext] || ext;
        assets[k] = 'data:image/' + mime + ';base64,' + fs.readFileSync("public" + k).toString("base64");
    }
}
// In a file:// preview, Next navigation and image helpers use a hash route and inline assets.
const shim = String.raw `
import { useSyncExternalStore, useMemo, lazy, Suspense } from "react";
export function usePathname() { return state().pathname; }
function state() { const hash = useSyncExternalStore(sub, () => location.hash); return useMemo(() => parse(hash), [hash]); }
function sub(fn) { window.addEventListener("hashchange", fn); return () => window.removeEventListener("hashchange", fn); }
export function useSearchParams() { return state().searchParams; }
export function useRouter() { return { push: x => go(x), replace: x => go(x, true) }; }
export function Link({ href, onClick, scroll, prefetch, ...props }) { return <a href={href.startsWith("/") ? "#" + href : href} onClick={e => { onClick?.(e); if (e.defaultPrevented || e.ctrlKey || e.metaKey || !href.startsWith("/"))
    return; e.preventDefault(); go(href, false, scroll !== false); }} {...props}/>; }
export function Image({ fill, unoptimized, priority, src, style, sizes, ...props }) { return <img loading={priority ? "eager" : "lazy"} src={asset(src)} style={fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", ...style } : style} {...props}/>; }
export function dynamic(fn, opt) { const Lazy = lazy(fn); return function Dynamic(props) { return <Suspense fallback={opt.loading()}><Lazy {...props}/></Suspense>; }; }
`;
const entry = String.raw `
import { createRoot } from "react-dom/client";
import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Missing from "./app/not-found";
import Layout from "./app/layout";
import Home from "./app/page";
import Records from "./app/records/page";
import Online from "./app/online/page";
import Catalog from "./app/games/page";
import Method from "./app/methodology/page";
import Admin from "./app/admin/source-review/page";
import Compare from "./app/compare/page";
import Dashboard from "./app/dashboard/page";
import Lab from "./app/data-lab/page";
import { GameDetail } from "./components/game/game-detail";
import { getGameBySlug } from "./lib/data/repository";
const routes = {
    "/": Home,
    "/records": Records,
    "/games": Catalog,
    "/online": Online,
    "/compare": Compare,
    "/dashboard": Dashboard,
    "/data-lab": Lab,
    "/methodology": Method,
    "/admin/source-review": Admin
};
function App() {
    const p = usePathname(), params = useSearchParams();
    const Screen = routes[p] ?? Missing;
    const game = p.startsWith("/game/") ? getGameBySlug(p.slice(6)) : null;
    useEffect(() => { document.title = (game?.title ?? document.querySelector("h1")?.innerText?.replaceAll("\n", " ") ?? "Rockstar") + " | Sales Universe"; if (parse().hash)
        scrollToItem(); }, [p]);
    return <Layout>{game ? <GameDetail key={p} game={game}/> : <Screen key={p} searchParams={Object.fromEntries(params)}/>}</Layout>;
}
createRoot(document.getElementById("app")).render(<App />);
`;
// Included in the preview before the bundled app and kept out of the Node runtime.
function driver() {
    const parse = (hash = location.hash) => new URL(hash.startsWith('#/') ? hash.slice(1) : '/', 'https://rockstar.invalid');
    const portable = u => location.href.split('#')[0] + "#" + u.pathname + u.search + u.hash;
    const asset = s => assets[s] || s;
    function scrollToItem() {
        const key = parse().hash.slice(1);
        if (key)
            requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById(key)?.scrollIntoView()));
    }
    function go(url, replace = false, scroll = true) {
        const dest = new URL(url, parse());
        try {
            history[replace ? "replaceState" : "pushState"](null, "", "#" + dest.pathname + dest.search + dest.hash);
            window.dispatchEvent(new Event("hashchange"));
        }
        catch {
            location.hash = dest.pathname + dest.search + dest.hash;
        }
        if (dest.hash)
            scrollToItem();
        else if (scroll)
            window.scrollTo({ top: 0, behavior: "instant" });
    }
    const previewState = { replaceState: (_a, _b, x) => go(x, true, false), pushState: (_a, _b, x) => go(x, false, false) };
    document.addEventListener("click", event => {
        const a = event.target.closest("a");
        if (!a || event.defaultPrevented || event.ctrlKey || event.metaKey)
            return;
        const h = a.getAttribute('href') || '';
        if (h.startsWith('/') || h.startsWith('#') && !h.startsWith('#/')) {
            event.preventDefault();
            go(h);
        }
    });
}
// Apply file-only rewrites in memory. Source files and the production build stay untouched.
async function build() {
    const worker = (await es.build({ entryPoints: ['components/data-lab/query.worker.ts'], bundle: true, minify: true, write: false, platform: 'browser', logLimit: 3 })).outputFiles[0].text;
    const tw = await require("postcss")([require("tailwindcss")('./tailwind.config.ts'), require('autoprefixer')]).process(source('app/globals.css'), { from: "app/globals.css" });
    const result = await es.build({ stdin: { contents: entry, loader: 'tsx', resolveDir: root }, define: { 'process.env.NODE_ENV': '"production"', 'process.env.DATABASE_URL': '""' }, bundle: true, minify: true, write: false, outfile: 'preview.js', platform: 'browser', jsx: 'automatic', logLimit: 4, loader: { '.module.css': 'local-css' }, plugins: [{ name: 'snapshot', setup(b) {
                    b.onResolve({ filter: /^next\// }, args => ({ path: args.path.slice(5), namespace: 'next' }));
                    b.onLoad({ filter: /.*/, namespace: 'next' }, args => ({ contents: shim + ({ image: 'export default Image;', dynamic: 'export default dynamic;', link: 'export default Link;' }[args.path] || ''), loader: 'jsx', resolveDir: root }));
                    b.onResolve({ filter: /^\/(fonts|images)\// }, a => ({ path: a.path, external: true }));
                    b.onLoad({ filter: /globals\.css$/ }, () => ({ contents: tw.css, loader: 'css' }));
                    b.onLoad({ filter: /\.tsx$/ }, a => {
                        if (a.path.includes("node_modules"))
                            return;
                        const k = path.relative(root, a.path).replaceAll('\\', '/');
                        let s = source(a.path);
                        if (k === "app/layout.tsx")
                            s = s.replace('<html lang="en" data-scroll-behavior="smooth">', '<>').replace('</html>', '</>').replace('<body>', '').replace('</body>', '');
                        if (k === "app/records/page.tsx")
                            s = s.replace('async function Records', 'function Records').replace('await searchParams', 'searchParams');
                        if (k === "components/data-lab/sql-lab-client.tsx")
                            s = s.replace('new URL("./query.worker.ts", import.meta.url)', 'window.sqlWorker');
                        if (k === "components/cards/game-poster.tsx")
                            s = s.replace('${game.cover}', '${asset(game.cover)}');
                        s = s.replaceAll(/(?:window\.)?location\.(pathname|search|hash)/g, 'parse().$1').replaceAll('window.history.', 'previewState.').replaceAll('new URL(location.href)', 'parse()').replaceAll('clipboard.writeText(url.href)', 'clipboard.writeText(portable(url))').replaceAll('setFallback(url.href)', 'setFallback(portable(url))');
                        s = s.replaceAll(/(<img[^>]*?src=\{)(src|cover)\}/g, '$1asset($2)}');
                        return { contents: s, loader: 'tsx' };
                    });
                } }] });
    const js = result.outputFiles.find(f => f.path.endsWith('js')).text;
    let css = result.outputFiles.find(f => f.path.endsWith('css')).text;
    css = css.replaceAll(/url\((["']?)(\/(?:fonts|images)\/[^)"']+)\1\)/g, (m, q, k) => 'url("' + (assets[k] || 'data:font/' + k.split('.').at(-1) + ';base64,' + fs.readFileSync('public' + k).toString('base64')) + '")');
    const setup = String(driver).slice(String(driver).indexOf('{') + 1, -1);
    const script = '(()=>{const process={env:{NODE_ENV:"production"}};const assets=' + JSON.stringify(assets) + ';window.sqlWorker=URL.createObjectURL(new Blob([' + JSON.stringify(worker) + '],{type:"text/javascript"}));' + setup + ';' + js + '\n})();';
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rockstar Sales Universe</title><style>' + css + '</style></head><body><div id="app"></div><script>' + script.replaceAll(/<\/script/gi, '<\\/script') + '</script><script type="text/plain" id="license-notes">' + licenses + '</script></body></html>');
    console.log(file, fs.statSync(file).size);
}
build().catch(e => { console.log(e.message.slice(0, 500)); process.exitCode = 1; });
