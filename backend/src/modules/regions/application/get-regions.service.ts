import { Injectable } from '@nestjs/common';
import { RegionEnum } from '../../../shared/enums/regions.enum';

/**
 * GetRegionsService
 *
 * Use case: Retrieve all available regions.
 *
 * @implements execute
 */
@Injectable()
export class GetRegionsService {
  execute() {
    return Object.entries(RegionEnum).map(([key, name]) => ({ key, name }));
  }
}
