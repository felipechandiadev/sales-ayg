import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Product } from './domain/product.entity';
import { ProductService } from './application/product.service';
import { ProductRepository } from './infrastructure/product.repository';
import { ProductController } from './presentation/product.controller';
import { StorageService } from '../../shared/infrastructure/storage/storage.service';
import { Unit } from '../unit/domain/unit.entity';
import { Category } from '../category/domain/category.entity';

@Module({
    imports: [TypeOrmModule.forFeature([Product, Unit, Category])],
    providers: [ProductService, ProductRepository, StorageService],
    controllers: [ProductController],
    exports: [ProductService],
})
export class ProductModule {}
