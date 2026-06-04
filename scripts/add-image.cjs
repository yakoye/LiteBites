#!/usr/bin/env node
const { generateImageEntry, parseArgs } = require('./image-utils.cjs');

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const result = await generateImageEntry({
    src: args.src,
    name: args.name,
    title: args.title,
    alt: args.alt,
    desc: args.desc,
    archiveOriginal: true,
  });

  console.log(result.wasExisting ? '已覆盖图片配置：' : '已新增图片配置：', result.name);
  console.log('imageKey:', result.name);
  console.log('manifest:', result.manifestPath);
  result.generated.forEach((file) => console.log('generated:', file));
  if (result.originalArchive) {
    console.log('original archived outside public:', result.originalArchive);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
