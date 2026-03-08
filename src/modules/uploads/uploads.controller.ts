import {
  Controller,
  Post,
  Get,
  Delete,
  Body,
  Param,
  Query,
  UseInterceptors,
  UploadedFile,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { UploadsService } from './uploads.service';

@ApiTags('Uploads')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploadsService: UploadsService) {}

  @Post('image/:folder')
  @ApiOperation({ summary: 'Upload an image to S3' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', { storage: memoryStorage() }),
  )
  uploadImage(
    @Param('folder') folder: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) throw new BadRequestException('No file provided');
    const validFolders = ['avatars', 'barbershops', 'barbers', 'services', 'promotions'];
    if (!validFolders.includes(folder)) {
      throw new BadRequestException('Invalid folder');
    }
    return this.uploadsService.uploadFile(file, folder as any);
  }

  @Get('presigned-url')
  @ApiOperation({ summary: 'Get a presigned URL for direct S3 upload' })
  getPresignedUploadUrl(
    @Query('folder') folder: string,
    @Query('contentType') contentType: string,
    @Query('ext') ext: string,
  ) {
    const validFolders = ['avatars', 'barbershops', 'barbers', 'services', 'promotions'];
    if (!validFolders.includes(folder)) {
      throw new BadRequestException('Invalid folder');
    }
    return this.uploadsService.getUploadPresignedUrl(folder as any, contentType, ext);
  }

  @Delete(':key')
  @ApiOperation({ summary: 'Delete a file from S3' })
  deleteFile(@Param('key') key: string) {
    return this.uploadsService.deleteFile(decodeURIComponent(key));
  }
}
