export async function rawImageDataToJpegBlob(image, quality = 0.9) {
    if (!image?.data || !image.width || !image.height || !image.colors) return null;
    if (image.data.length !== image.width * image.height * image.colors) return null;

    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    if (!context) return null;

    const pixels = new Uint8ClampedArray(image.width * image.height * 4);
    for (let source = 0, target = 0; source < image.data.length; source += image.colors, target += 4) {
        const red = image.data[source];
        const green = image.data[source + Math.min(1, image.colors - 1)];
        const blue = image.data[source + Math.min(2, image.colors - 1)];
        const scale = image.bits === 16 ? 1 / 257 : 1;
        pixels[target] = red * scale;
        pixels[target + 1] = green * scale;
        pixels[target + 2] = blue * scale;
        pixels[target + 3] = 255;
    }

    context.putImageData(new ImageData(pixels, image.width, image.height), 0, 0);
    return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
}
