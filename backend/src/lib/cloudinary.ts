import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';

export function isCloudinaryConfigured(): boolean {
  return Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);
}

export async function saveUploadedProductImage(file: Express.Multer.File): Promise<{
  url: string;
  storage: 'cloudinary' | 'local';
}> {
  if (isCloudinaryConfigured()) {
    // Signed upload via Cloudinary REST API
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = 'heritage-vastra/products';
    const signatureRaw = `folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`;
    const signature = crypto.createHash('sha1').update(signatureRaw).digest('hex');

    const form = new FormData();
    const blob = new Blob([new Uint8Array(file.buffer)], { type: file.mimetype });
    form.append('file', blob, file.originalname);
    form.append('api_key', env.CLOUDINARY_API_KEY!);
    form.append('timestamp', String(timestamp));
    form.append('folder', folder);
    form.append('signature', signature);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/image/upload`,
      { method: 'POST', body: form }
    );
    if (response.ok) {
      const data = (await response.json()) as { secure_url: string };
      return { url: data.secure_url, storage: 'cloudinary' };
    }
  }

  const uploadsDir = path.resolve(process.cwd(), 'uploads/products');
  await fs.mkdir(uploadsDir, { recursive: true });
  const ext = path.extname(file.originalname).toLowerCase() || '.webp';
  const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  await fs.writeFile(path.join(uploadsDir, safeName), file.buffer);
  return { url: `/uploads/products/${safeName}`, storage: 'local' };
}
