const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const PUBLIC_IMAGES_DIR = path.join(PROJECT_ROOT, 'client', 'public', 'images');
const GENERATED_DIR = path.join(PUBLIC_IMAGES_DIR, 'generated');
const IMAGE_DATA_DIR = path.join(PROJECT_ROOT, 'client', 'src', 'data');
const ORIGINAL_ARCHIVE_DIR = path.join(IMAGE_DATA_DIR, 'image-originals');
const MANIFEST_PATH = path.join(IMAGE_DATA_DIR, 'image-manifest.json');
const TARGET_SIZES = [320, 480, 768, 1200];
const WEBP_QUALITY = 76;

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function toWebSlash(value) {
  return value.replace(/\\/g, '/');
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith('--')) {
      continue;
    }

    const key = token.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith('--')) {
      args[key] = true;
      continue;
    }

    args[key] = next;
    i += 1;
  }

  if (args.config) {
    const configPath = path.resolve(String(args.config));
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    return { ...config, ...args, config: undefined };
  }

  return args;
}

function assertImageName(name) {
  if (!name || !/^[a-z0-9][a-z0-9-]*$/i.test(name)) {
    throw new Error('name 只能使用英文、数字和中划线，例如 tomato-egg');
  }
}

function readManifest() {
  if (!fs.existsSync(MANIFEST_PATH)) {
    return {};
  }

  return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8').replace(/^\uFEFF/, ''));
}

function writeManifest(manifest) {
  ensureDir(path.dirname(MANIFEST_PATH));
  const sorted = Object.fromEntries(
    Object.entries(manifest).sort(([left], [right]) => left.localeCompare(right)),
  );
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(sorted, null, 2)}\n`, 'utf8');
}

function pickOutputSizes(width) {
  if (!width) {
    return TARGET_SIZES;
  }

  const sizes = TARGET_SIZES.filter((targetWidth) => targetWidth <= width);
  return sizes.length > 0 ? sizes : [width];
}

async function generateImageEntry(options) {
  const {
    src,
    name,
    title = name,
    alt = title,
    desc = '',
    archiveOriginal = true,
  } = options;

  if (!src) {
    throw new Error('缺少 --src 图片路径');
  }

  const sourcePath = path.resolve(src);
  if (!fs.existsSync(sourcePath)) {
    throw new Error(`图片不存在：${sourcePath}`);
  }

  assertImageName(name);
  ensureDir(GENERATED_DIR);
  ensureDir(IMAGE_DATA_DIR);

  const metadata = await sharp(sourcePath).metadata();
  const outputSizes = pickOutputSizes(metadata.width);

  const generated = [];
  for (const width of outputSizes) {
    const outputPath = path.join(GENERATED_DIR, `${name}-${width}.webp`);
    await sharp(sourcePath)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY })
      .toFile(outputPath);
    generated.push(outputPath);
  }

  let originalArchive;
  if (archiveOriginal) {
    ensureDir(ORIGINAL_ARCHIVE_DIR);
    const ext = path.extname(sourcePath).toLowerCase() || '.jpg';
    const archivePath = path.join(ORIGINAL_ARCHIVE_DIR, `${name}${ext}`);
    fs.copyFileSync(sourcePath, archivePath);
    originalArchive = toWebSlash(path.relative(PROJECT_ROOT, archivePath));
  }

  const manifest = readManifest();
  const wasExisting = Boolean(manifest[name]);
  manifest[name] = {
    name,
    title,
    alt,
    desc,
    basePath: `/images/generated/${name}`,
    sizes: outputSizes,
    format: 'webp',
    width: metadata.width || null,
    height: metadata.height || null,
    ...(originalArchive ? { originalArchive } : {}),
  };
  writeManifest(manifest);

  return {
    name,
    wasExisting,
    manifestPath: MANIFEST_PATH,
    generated,
    originalArchive,
  };
}

module.exports = {
  PROJECT_ROOT,
  PUBLIC_IMAGES_DIR,
  GENERATED_DIR,
  MANIFEST_PATH,
  TARGET_SIZES,
  generateImageEntry,
  parseArgs,
};
