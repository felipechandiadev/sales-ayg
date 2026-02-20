export interface IProductRepository {
    create(data: any): any;
    save(entity: any): Promise<any>;
    find(): Promise<any[]>;
    findOne(options: any): Promise<any>;
    update(id: string, data: any): Promise<any>;
    softDelete(id: string): Promise<any>;
}
