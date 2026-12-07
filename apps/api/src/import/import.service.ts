import { Injectable } from '@nestjs/common';
import { Unit } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ConfirmReceiptDto } from './dto/import.dto';

@Injectable()
export class ImportService {
  private readonly ingestUrl = process.env.INGEST_URL || 'http://localhost:8000';

  constructor(private readonly prisma: PrismaService) {}

  async lookupBarcode(householdId: string, barcode: string) {
    const localItem = await this.prisma.item.findFirst({
      where: { householdId, barcode },
    });
    if (localItem) {
      return {
        found: true,
        source: 'household',
        product: {
          itemId: localItem.id,
          barcode,
          name: localItem.name,
          brand: localItem.brand,
          category: localItem.category,
          preferredAisle: localItem.preferredAisle,
          defaultUnit: localItem.defaultUnit,
        },
      };
    }

    try {
      const res = await fetch(`${this.ingestUrl}/barcode/${encodeURIComponent(barcode)}`);
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Fallback when ingest service is offline
    }

    return {
      found: false,
      source: 'fallback',
      product: {
        barcode,
        name: `Product (${barcode})`,
        brand: 'Unknown',
        category: 'Pantry',
        preferredAisle: 'General',
        defaultUnit: Unit.PIECE,
      },
    };
  }

  async parseReceipt(file: Express.Multer.File) {
    try {
      const formData = new FormData();
      const blob = new Blob([new Uint8Array(file.buffer)], { type: file.mimetype });
      formData.append('file', blob, file.originalname);

      const res = await fetch(`${this.ingestUrl}/receipt/ocr`, {
        method: 'POST',
        body: formData,
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Fallback when ingest service is offline
    }

    return {
      source: 'fallback',
      storeName: 'Demo Fresh Mart',
      purchaseDate: new Date().toISOString().split('T')[0],
      currency: 'INR',
      items: [
        { name: 'Whole Milk', quantity: 2, unit: 'L', price: 136, category: 'Dairy', aisle: 'Dairy & Chilled' },
        { name: 'Tomatoes', quantity: 1, unit: 'KG', price: 45, category: 'Produce', aisle: 'Fresh Produce' },
      ],
      note: 'Ingestion service unavailable; loaded editable demo receipt fallback.',
    };
  }

  async confirmReceipt(householdId: string, dto: ConfirmReceiptDto) {
    const purchaseDate = dto.purchaseDate ? new Date(dto.purchaseDate) : new Date();
    const createdLots: any[] = [];

    for (const entry of dto.items) {
      const item = await this.prisma.item.upsert({
        where: {
          householdId_name: {
            householdId,
            name: entry.name,
          },
        },
        update: {},
        create: {
          householdId,
          name: entry.name,
          category: entry.category || 'Pantry',
          preferredAisle: entry.aisle || 'General',
          defaultUnit: entry.unit,
          minStock: 1,
        },
      });

      const lot = await this.prisma.inventoryLot.create({
        data: {
          householdId,
          itemId: item.id,
          purchasedQuantity: entry.quantity,
          consumedQuantity: 0,
          unit: entry.unit,
          purchaseDate,
          expiryDate: entry.expiryDate ? new Date(entry.expiryDate) : null,
          storeName: dto.storeName,
          unitPrice: entry.price,
          currency: 'INR',
        },
      });

      await this.prisma.priceHistory.create({
        data: {
          householdId,
          itemId: item.id,
          storeName: dto.storeName,
          price: entry.price,
          currency: 'INR',
          quantity: entry.quantity,
          unit: entry.unit,
          recordedAt: purchaseDate,
        },
      });

      createdLots.push(lot);
    }

    return { importedCount: createdLots.length, lots: createdLots };
  }
}
