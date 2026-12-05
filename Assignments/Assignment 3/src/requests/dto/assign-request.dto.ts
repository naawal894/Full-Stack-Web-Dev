import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, Min } from 'class-validator';

export class AssignRequestDto {
  @Type(() => Number)
  @IsNotEmpty()
  @IsInt()
  @Min(1)
  technicianId!: number;
}
