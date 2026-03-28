import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from './domain/product.entity';
import { CreateProductService } from './application/create-product.service';
import { UpdateProductService } from './application/update-product.service';
import { DeleteProductService } from './application/delete-product.service';
import { RemoveProductService } from './application/remove-product.service';
import { ListProductsService } from './application/list-products.service';
import { FindProductByBarcodeService } from './application/find-product-by-barcode.service';
import { GetProductByIdService } from './application/get-product-by-id.service';
import { ProductController } from './presentation/product.controller';
import { Unit } from '../unit/domain/unit.entity';
import { Category } from '../category/domain/category.entity';
import { MediaModule } from '../media/media.module';

/**
 * ProductModule
 *
 * Feature module for product management.
 * Implements Feature-Based DDD with Single Responsibility Principle.
 * Each service corresponds to a single use case.
 */
@Module({
    imports: [
        TypeOrmModule.forFeature([Product, Unit, Category]),
        MediaModule,
    ],
    providers: [
        CreateProductService,
        UpdateProductService,
        DeleteProductService,
        RemoveProductService,
        ListProductsService,
        FindProductByBarcodeService,
        GetProductByIdService,
    ],
    controllers: [ProductController],
    exports: [
        CreateProductService,
        UpdateProductService,
        DeleteProductService,
        RemoveProductService,
        ListProductsService,
        FindProductByBarcodeService,
        GetProductByIdService,
    ],
})
export class ProductModule {}
