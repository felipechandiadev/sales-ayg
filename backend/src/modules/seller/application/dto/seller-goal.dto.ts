import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsEnum, IsInt, IsString, IsUUID, Matches, Max, Min, ValidateNested } from 'class-validator';
import { GoalMetric } from '../../domain/seller-goal.entity';

const PERIOD = /^\d{4}-(0[1-9]|1[0-2])$/;
const PERIOD_MESSAGE = 'El período debe tener formato YYYY-MM';

export class GoalItemDto {
  @IsUUID()
  sellerId!: string;

  @IsEnum(GoalMetric)
  metric!: GoalMetric;

  @IsInt()
  @Min(1, { message: 'La meta debe ser mayor que 0' })
  @Max(2_000_000_000)
  targetAmount!: number;
}

export class UpsertGoalDto extends GoalItemDto {
  @IsString()
  @Matches(PERIOD, { message: PERIOD_MESSAGE })
  period!: string;
}

export class BulkGoalsDto {
  @IsString()
  @Matches(PERIOD, { message: PERIOD_MESSAGE })
  period!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => GoalItemDto)
  goals!: GoalItemDto[];
}

export class CopyGoalsDto {
  @IsString()
  @Matches(PERIOD, { message: PERIOD_MESSAGE })
  fromPeriod!: string;

  @IsString()
  @Matches(PERIOD, { message: PERIOD_MESSAGE })
  toPeriod!: string;
}
