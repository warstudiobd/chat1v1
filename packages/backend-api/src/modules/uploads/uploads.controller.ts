import {
  BadRequestException,
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { extname, join } from 'path';
import { AdminAuthGuard, Roles } from '../../common/auth.guards';
import { uploadKind } from '../../common/animation';

export const UPLOAD_DIR = process.env.UPLOAD_DIR ?? join(process.cwd(), 'uploads');
export const UPLOAD_PREFIX = '/uploads';
const MAX_BYTES = 10 * 1024 * 1024;

@UseGuards(AdminAuthGuard)
@Roles('OFFICIAL')
@Controller('api/admin/uploads')
export class UploadsController {
  /**
   * Stores an animation or image under UPLOAD_DIR/animations and returns its public URL.
   * `detectedType` is SVGA for .svga, LOTTIE for .json/.lottie, and IMAGE for .png/.webp.
   * Note: local disk is ephemeral on most hosts. Move to object storage before production.
   */
  @Post('animation')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_BYTES } }))
  async upload(@UploadedFile() file?: { originalname: string; buffer: Buffer; size: number }) {
    if (!file) throw new BadRequestException('Missing file field "file"');
    const detectedType = uploadKind(file.originalname);
    if (!detectedType) {
      throw new BadRequestException('Allowed types: .svga, .json, .lottie, .png, .webp');
    }
    const dir = join(UPLOAD_DIR, 'animations');
    await mkdir(dir, { recursive: true });
    const name = `${randomUUID()}${extname(file.originalname).toLowerCase()}`;
    await writeFile(join(dir, name), file.buffer);
    return { url: `${UPLOAD_PREFIX}/animations/${name}`, detectedType };
  }
}
