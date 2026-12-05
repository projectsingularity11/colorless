import { createHash } from "node:crypto";
import { access, rename, writeFile } from "node:fs/promises";
import sharp from "sharp";

const root = new URL("../public/vendor/", import.meta.url);
const headers = { "User-Agent": "Colorless asset build (github.com/projectsingularity11/colorless)" };

async function download(url, checksum, algorithm = "md5") {
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(55_000) });
  if (!response.ok) throw Error(`Asset request returned ${response.status}: ${url}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (checksum && createHash(algorithm).update(bytes).digest("hex") !== checksum) {
    throw Error(`Asset checksum changed: ${url}`);
  }
  return bytes;
}

function pad(bytes, fill) {
  return Buffer.concat([bytes, Buffer.alloc((4 - bytes.length % 4) % 4, fill)]);
}

async function packageModel(id) {
  const meta = JSON.parse(await download(`https://api.polyhaven.com/files/${id}`));
  const model = meta.gltf["1k"].gltf;
  const gltf = JSON.parse(await download(model.url, model.md5));
  const { url, md5 } = model.include[gltf.buffers[0].uri];
  const geometry = pad(await download(url, md5), 0);
  const textures = await Promise.all(gltf.images.map(async ({ uri }) => {
    const image = model.include[uri];
    return pad(await sharp(await download(image.url, image.md5))
      .resize({ width: 512, height: 512, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 76 }).toBuffer(), 0);
  }));
  let offset = geometry.length;
  for (let i = 0; i < textures.length; i++) {
    const image = gltf.images[i];
    delete image.uri;
    image.mimeType = "image/jpeg";
    image.bufferView = gltf.bufferViews.length;
    gltf.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: textures[i].length });
    offset += textures[i].length;
  }
  gltf.buffers = [{ byteLength: offset }];
  const json = pad(Buffer.from(JSON.stringify(gltf)), 32);
  const header = Buffer.alloc(20);
  header.write("glTF");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(header.length + json.length + 8 + offset, 8);
  header.writeUInt32LE(json.length, 12);
  header.write("JSON", 16);
  const binaryHeader = Buffer.alloc(8);
  binaryHeader.writeUInt32LE(offset);
  binaryHeader.write("BIN", 4);
  return Buffer.concat([header, json, binaryHeader, geometry, ...textures]);
}

async function asset(file, prepare) {
  const dest = new URL(file, root);
  if (await access(dest).then(() => true, () => false)) return;
  const temp = new URL(file + ".part", root);
  await writeFile(temp, await prepare());
  await rename(temp, dest);
  console.log(file);
}

const modelIds = ["metal_office_desk", "vintage_day_bed", "classic_laptop", "binder_notebook", "wooden_table_02"];
const roof = "https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/hotel_rooftop_balcony.jpg";
const greenhouse = "https://upload.wikimedia.org/wikipedia/commons/b/b8/Flowers_and_Greenhouse_in_school_garden%2C_botanical_garden%2C_Jerusalem%2C_Israel.jpg";
const backpack = "https://raw.githubusercontent.com/trebeljahr/quaternius-showcase/0128ca510d653bb04d6d1e4885bd8890b5050b4f/public/glb/rpg_items_pack/Backpack.glb";
const outdoor = "https://opengameart.org/sites/default/files/amb_outdoor1_loop.mp3";
await Promise.all([
  ...modelIds.map((id) => asset(`props/${id}.glb`, () => packageModel(id))),
  asset("sets/school-roof.webp", async () => sharp(await download(roof, "011c91d352fc924987b8948b5e93ef4e"))
    .resize({ width: 3072 }).webp({ quality: 79 }).toBuffer()),
  asset("sets/greenhouse-photo.webp", async () => sharp(await download(greenhouse, "0334d5a4acdcf03db2fe9ed2cf7960e41d2eb0da9939ff41e4c13cfe0de0bdb5", "sha256"))
    .resize({ width: 440, height: 520, fit: "cover" }).webp({ quality: 81 }).toBuffer()),
  asset("props/schoolbag.glb", () => download(backpack, "404af15a4bc0a955d9d8133d16de7a4b900663f3a11f5364624ab8e7e9b6f68a", "sha256")),
  asset("audio/roof-ambience.mp3", () => download(outdoor, "c3ddd0d3afa9e20605673d8639ef79536f1b96a68da8714aa9f0a146cc010d2a", "sha256")),
]);
