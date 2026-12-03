import type { UploadedImage } from '../domain/uploaded-image';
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
    BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { uploadOptions } from '@shared/constants/upload';
import { assertUploadedContent } from '@shared/utils/file-signature.util';
import { CreateProductService } from '../application/create-product.service';
import { ListProductsService } from '../application/list-products.service';
import { GetProductByIdService } from '../application/get-product-by-id.service';
import { FindProductByBarcodeService } from '../application/find-product-by-barcode.service';
import { UpdateProductService } from '../application/update-product.service';
import { RemoveProductService } from '../application/remove-product.service';
import { CreateProductDto } from '../application/dto/create-product.dto';
import { UpdateProductDto } from '../application/dto/update-product.dto';
import { JwtAuthGuard } from '../../../shared/guards/jwt-auth.guard';
import { MediaService } from '../../media/application/media.service';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';

@Controller('products')
export class ProductController {
    constructor(
        private readonly createProductService: CreateProductService,
        private readonly listProductsService: ListProductsService,
        private readonly getProductByIdService: GetProductByIdService,
        private readonly findProductByBarcodeService: FindProductByBarcodeService,
        private readonly updateProductService: UpdateProductService,
        private readonly removeProductService: RemoveProductService,
        private readonly mediaService: MediaService,
    ) {}

    @Roles(UserRole.ADMIN)

    @Post()
    @UseGuards(JwtAuthGuard)
    @UseInterceptors(FileInterceptor('image', uploadOptions))
    async create(
        @Body() createProductDto: CreateProductDto,
        @UploadedFile() file?: UploadedImage,
    ) {
        assertUploadedContent(file);
        return {
            data: await this.createProductService.execute(createProductDto, file),
            timestamp: new Date().toISOString(),
        };
    }

    @Get()
    async findAll() {
        return {
            data: await this.listProductsService.execute(),
            timestamp: new Date().toISOString(),
        };
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        return {
            data: await this.getProductByIdService.execute(id),
            timestamp: new Date().toISOString(),
        };
    }

    /**
     * GET /products/barcode/:code
     * Buscar producto por código de barras.
     */
    @Get('barcode/:code')
    async findByBarcode(@Param('code') code: string) {
        const data = await this.findProductByBarcodeService.execute(code);
        return { data, timestamp: new Date().toISOString() };
    }

    @Roles(UserRole.ADMIN)

    @Patch(':id')
    @UseGuards(JwtAuthGuard)
    @UseInterceptors(FileInterceptor('image', uploadOptions))
    async update(
        @Param('id') id: string,
        @Body() updateProductDto: UpdateProductDto,
        @UploadedFile() file?: UploadedImage,
    ) {
        assertUploadedContent(file);
        return {
            data: await this.updateProductService.execute(id, updateProductDto, file),
            timestamp: new Date().toISOString(),
        };
    }

    @Roles(UserRole.ADMIN)

    @Delete(':id')
    @UseGuards(JwtAuthGuard)
    async remove(@Param('id') id: string) {
        await this.removeProductService.execute(id);
        return {
            data: { id, message: 'Producto eliminado exitosamente' },
            timestamp: new Date().toISOString(),
        };
    }

    @Roles(UserRole.ADMIN)

    @Post('upload/image')
    @UseGuards(JwtAuthGuard)
    @UseInterceptors(FileInterceptor('image', uploadOptions))
    async uploadImage(@UploadedFile() file: UploadedImage) {
        assertUploadedContent(file);
        if (!file) {
            throw new BadRequestException('No image file provided');
        }

        try {
            const media = await this.mediaService.uploadFile(file, {
                entityType: 'product-temp',
                entityId: 'temp',
                description: 'Temporary product image upload',
            });

            return {
                data: {
                    url: this.mediaService.getMediaUrl(media),
                    mediaId: media.id,
                    message: 'Imagen subida exitosamente',
                },
                timestamp: new Date().toISOString(),
            };
        } catch (error) {
            throw new BadRequestException(
                'Error al subir imagen: ' + (error as Error).message,
            );
        }
    }
}
