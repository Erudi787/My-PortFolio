// The 3D room covers the home page where the browser can run it, but that is
// only known after the page has loaded and hydrated (and the scene's chunk
// still has to arrive). Without this, the 2D page shows for a moment first.
//
// <Enter3dScript /> runs before first paint and, when home is likely to go 3D
// (on /, the visitor has not left the 3D room this session, no reduced motion
// or data saver), marks <html data-enter3d> so a black cover hides the 2D
// page. The home entry clears it once it knows (see clearEnter3d): straight
// away when the 3D room will not show, or as its own black loading cover takes
// over. A timeout clears it anyway, so a failed script can never blank the page.

const ATTR = 'data-enter3d';
const VIEW_KEY = 'scene:view'; // as in variant/cafe/view-store.ts

// Plain ES5 in a string: it must not depend on the bundle.
const SCRIPT = `(function(){try{
if(location.pathname!=='/')return;
var v=null;try{v=sessionStorage.getItem(${JSON.stringify(VIEW_KEY)})}catch(e){}
if(v==='plain')return;
if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var n=navigator;if(n.connection&&n.connection.saveData)return;
if(typeof n.deviceMemory==='number'&&n.deviceMemory<2)return;
var r=document.documentElement;r.setAttribute(${JSON.stringify(ATTR)},'');
setTimeout(function(){r.removeAttribute(${JSON.stringify(ATTR)})},8000);
}catch(e){}})();`;

const STYLE = `html[${ATTR}] body::after{content:'';position:fixed;inset:0;z-index:55;background:#000;pointer-events:none}`;

/** Server component: put it early in <body>, next to the scene script. */
export function Enter3dScript() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: STYLE }} />
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
    </>
  );
}

/** The home entry knows now: lift the pre-paint cover. */
export function clearEnter3d() {
  document.documentElement.removeAttribute(ATTR);
}

/** Black, like the 3D room's own first frame: shown while its chunk loads. */
export function Enter3dLoading() {
  return <div className="fixed inset-0 z-[60] bg-black" aria-hidden="true" />;
}
