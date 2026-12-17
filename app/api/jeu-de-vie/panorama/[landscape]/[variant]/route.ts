import { open } from "node:fs/promises";
import path from "node:path";
import { sceneLandscapes } from "../../../../../../lib/life-landscape";

const variantCount = 16;
const headerSize = variantCount * 4;
const availableLandscapes = new Set<string>(sceneLandscapes);

export async function GET(_request: Request, { params }: { params: Promise<{ landscape: string; variant: string }> }) {
  const { landscape, variant } = await params;
  if (!availableLandscapes.has(landscape) || !/^(?:[0-9]|1[0-5])\.webp$/.test(variant)) {
    return new Response(null, { status: 404 });
  }

  const index = Number.parseInt(variant, 10);
  const filename = path.join(process.cwd(), "lib", "data", "life-panoramas", landscape + ".bin");
  try {
    const file = await open(filename, "r");
    try {
      const header = Buffer.alloc(headerSize);
      if ((await file.read(header, 0, header.length, 0)).bytesRead !== headerSize) throw new Error("Missing image index");
      let offset = headerSize;
      for (let i = 0; i < index; i++) offset += header.readUInt32LE(i * 4);
      const size = header.readUInt32LE(index * 4);
      if (!size || size > 200000) throw new Error("Invalid image length");
      const image = new Uint8Array(size);
      if ((await file.read(image, 0, size, offset)).bytesRead !== size) throw new Error("Incomplete image");
      return new Response(image, {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "public, max-age=86400, s-maxage=604800",
        },
      });
    } finally {
      await file.close();
    }
  } catch {
    return new Response(null, { status: 503 });
  }
}
