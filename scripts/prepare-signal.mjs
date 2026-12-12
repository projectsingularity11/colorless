import { createHash } from "node:crypto";
import { access, mkdir, rename, writeFile } from "node:fs/promises";
import sharp from "sharp";

const dir = new URL("../public/signal/", import.meta.url);
await mkdir(dir, { recursive: true });

async function stage(name, create) {
  const path = new URL(name, dir);
  if (await access(path).then(() => true, () => false)) return;
  const next = new URL(name + ".part", dir);
  await writeFile(next, await create());
  await rename(next, path);
}
async function download(url, sha) {
  const response = await fetch(url, {
    headers: { "User-Agent": "Undertone asset preparation" },
    signal: AbortSignal.timeout(45_000),
  });
  if (!response.ok) throw Error(`Asset download returned ${response.status}: ${url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (sha && createHash("sha256").update(bytes).digest("hex") !== sha) throw Error(`Asset checksum changed: ${url}`);
  return bytes;
}
const downloads = [
  ["rain.mp3","https://incompetech.com/music/royalty-free/mp3-royaltyfree/Gymnopedie%20No%201.mp3","8cba6bb3da51066ad39520ec218a327bb6222d8fb32bc52f28a1e90b67756f70"],
  ["hanken.woff2","https://fonts.gstatic.com/s/hankengrotesk/v12/ieVn2YZDLWuGJpnzaiwFXS9tYtpd59A.woff2"],
  ["fraunces.woff2","https://fonts.gstatic.com/s/fraunces/v38/6NU78FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0KxC9TeA.woff2"],
  ["hanken-OFL.txt","https://raw.githubusercontent.com/google/fonts/main/ofl/hankengrotesk/OFL.txt"],
  ["fraunces-OFL.txt","https://raw.githubusercontent.com/google/fonts/main/ofl/fraunces/OFL.txt"],
];

async function icon() {
  const size = 64;
  const bytes = Buffer.alloc(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const cx=x-31.5,cy=y-31.5,r=Math.hypot(cx,cy),a=Math.atan2(cy,cx);
    let color = [0,0,0,0];
    if(r<19+5*Math.cos(a*8))color=[255,203,109,255];
    if(r<12.5)color=[255,231,158,255];
    if(Math.hypot(Math.abs(cx)-4.5,(cy+1)*.72)<2 || (cy>=4&&cy<=7&&Math.abs(cx)<3&&cy>6-Math.abs(cx)*.45))color=[61,43,78,255];
    bytes.set(color,(y*size+x)*4);
  }
  return sharp(bytes,{raw:{width:size,height:size,channels:4}}).png().toBuffer();
}
// Greg Zaal, Shanghai Bund, Poly Haven (CC0). Keep the full sphere for reflections.
const bund=()=>download("https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/shanghai_bund.jpg","8976e91394c6594b76f0cac3f7e0b667ff50dd6b035b5b9ada7e1da84478f589");
await stage("bund.webp",async()=>sharp(await bund()).resize(4096).webp({quality:88}).toBuffer());
await Promise.all([
  ...downloads.map(([name,url,sha])=>stage(name,()=>download(url,sha))),
  stage("icon.png",icon),
]);
