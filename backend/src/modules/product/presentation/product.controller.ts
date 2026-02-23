import {
    Controller,
    Post,
    Get,
    Patch,
    Delete,
    Body,
    Param,
    UseInterceptors,
    UploadedFile,
    UseGuards,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ProductService } from '../application/product.service';
import { CreateProductDto } from '../application/dto/create-product.dto';
import { UpdateProductDto } from '../application/dto/update-product.dto';
import { JwtAuthGuard } from '../../../shared/guards/jwt-auth.guard';
import { StorageService } from '../../../shared/infrastructure/storage/storage.service';

@Controller('products')
export class ProductController {
    constructor(
        private readonly productService: ProductService,
        private readonly storageService: StorageService,
    ) {}

    @Post()
    @UseGuards(JwtAuthGuard)
    @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 100 * 1024 * 1024 } }))
    async create(
        @Body() createProductDto: CreateProductDto,
        @UploadedFile() file?: any,
    ) {
        return {
            data: await this.productService.create(createProductDto, file),
            timestamp: new Date().toISOString(),
        };
    }

    @Get()
    async findAll() {
        return {
            data: await this.productService.findAll(),
            timestamp: new Date().toISOString(),
        };
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        return {
            data: await this.productService.findOne(id),
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * GET /products/barcode/:code
     * Buscar producto por código de barras.
     */
    @Get('barcode/:code')
    async findByBarcode(@Param('code') code: string) {
        const data = await this.productService.findByBarcode(code);
        return { data, timestamp: new Date().toISOString() };
    }

    @Patch(':id')
    @UseGuards(JwtAuthGuard)
    @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 100 * 1024 * 1024 } }))
    async update(
        @Param('id') id: string,
        @Body() updateProductDto: UpdateProductDto,
        @UploadedFile() file?: any,
    ) {
        return {
            data: await this.productService.update(id, updateProductDto, file),
            timestamp: new Date().toISOString(),
        };
    }

    @Delete(':id')
    @UseGuards(JwtAuthGuard)
    async remove(@Param('id') id: string) {
        await this.productService.remove(id);
        return {
            data: { id, message: 'Producto eliminado exitosamente' },
            timestamp: new Date().toISOString(),
        };
    }

    @Post('upload/image')
    @UseGuards(JwtAuthGuard)
    @UseInterceptors(FileInterceptor('image', { limits: { fileSize: 100 * 1024 * 1024 } }))
    async uploadImage(@UploadedFile() file: any) {
        try {
            const { url, key } = await this.storageService.uploadFile(
                file,
                'products',
            );
            return {
                data: {
                    url,
                    key,
                    message: 'Imagen subida exitosamente a Cloudflare R2',
                },
                timestamp: new Date().toISOString(),
            };
        } catch (error) {
            return {
                error: (error as Error).message,
                timestamp: new Date().toISOString(),
            };
        }
    }
}
