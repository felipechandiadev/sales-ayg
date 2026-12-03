import type { UploadedImage } from '../domain/uploaded-image';
import { Injectable } from '@nestjs/common';
import { ProductReadService } from './product-read.service';
import { ProductWriteService } from './product-write.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product } from '../domain/product.entity';

@Injectable()
export class ProductService {
    constructor(
        private readonly readService: ProductReadService,
        private readonly writeService: ProductWriteService,
    ) {}

    async create(createDto: CreateProductDto, imageFile?: UploadedImage): Promise<Product> {
        return this.writeService.create(createDto, imageFile);
    }

    async findAll(): Promise<Product[]> {
        return this.readService.findAll();
    }

    async findByBarcode(barcode: string): Promise<Product | null> {
        return this.readService.findByBarcode(barcode);
    }

    async findOne(id: string): Promise<Product> {
        return this.readService.findOne(id);
    }

    async update(id: string, updateDto: UpdateProductDto, imageFile?: UploadedImage): Promise<Product> {
        return this.writeService.update(id, updateDto, imageFile);
    }

    async remove(id: string): Promise<void> {
        return this.writeService.remove(id);
    }

    async deleteHard(id: string): Promise<void> {
        return this.writeService.deleteHard(id);
    }
}
