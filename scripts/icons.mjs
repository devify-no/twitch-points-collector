import sharp from "sharp";
for (const size of [16, 32, 48, 96, 128]) {
  await sharp("src/assets/coin.svg", { density: 256 })
    .resize(size)
    .png()
    .toFile("public/icon/" + size + ".png");
}
