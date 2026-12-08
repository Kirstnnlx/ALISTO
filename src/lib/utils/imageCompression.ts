// image compression utility using native html5 canvas
// reduces dimensions and file size before uploading to supabase storage

export type CompressOptions = {
  maxWidth?: number;
  maxHeight?: number;
  quality?: number;
  outputType?: "image/jpeg" | "image/webp";
};

// compresses an image file to target dimensions and quality
export async function compressImage(
  file: File,
  options: CompressOptions = {}
): Promise<File> {
  const {
    maxWidth = 1920,
    maxHeight = 1920,
    quality = 0.8,
    outputType = "image/jpeg",
  } = options;

  // return immediately if the file is not an image
  if (!file.type.startsWith("image/")) {
    return file;
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let { width, height } = img;

      // maintain aspect ratio within maximum bounds
      if (width > maxWidth || height > maxHeight) {
        if (width / height > maxWidth / maxHeight) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return reject(
          new Error("Hindi masimulan ang canvas context para sa larawan.")
        );
      }

      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            return reject(
              new Error("Nabigo ang pag-compress sa larawan.")
            );
          }

          // ensure extension matches output format
          const baseName = file.name.replace(/\.[^/.]+$/, "");
          const extension = outputType === "image/webp" ? "webp" : "jpg";
          const compressedFile = new File(
            [blob],
            `${baseName}.${extension}`,
            {
              type: outputType,
              lastModified: Date.now(),
            }
          );

          resolve(compressedFile);
        },
        outputType,
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Hindi mabasa ang napiling larawan."));
    };

    img.src = objectUrl;
  });
}
