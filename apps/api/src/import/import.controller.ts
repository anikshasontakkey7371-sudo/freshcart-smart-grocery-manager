import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { HouseholdGuard } from '../common/guards/household.guard';
import { ImportService } from './import.service';
import { ConfirmReceiptDto } from './dto/import.dto';

@Controller('households/:householdId/import')
@UseGuards(JwtAuthGuard, HouseholdGuard)
export class ImportController {
  constructor(private readonly importService: ImportService) {}

  @Get('barcode/:code')
  lookupBarcode(@Param('householdId') householdId: string, @Param('code') code: string) {
    return this.importService.lookupBarcode(householdId, code);
  }

  @Post('receipt')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.mimetype)) {
          return cb(new BadRequestException('Only JPG, PNG, WEBP, or PDF receipts are allowed'), false);
        }
        cb(null, true);
      },
    }),
  )
  parseReceipt(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Receipt file is required');
    }
    return this.importService.parseReceipt(file);
  }

  @Post('receipt/confirm')
  confirmReceipt(@Param('householdId') householdId: string, @Body() dto: ConfirmReceiptDto) {
    return this.importService.confirmReceipt(householdId, dto);
  }
}
