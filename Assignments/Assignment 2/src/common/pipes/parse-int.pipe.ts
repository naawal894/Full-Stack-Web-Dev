import {
  PipeTransform,
  Injectable,
  ArgumentMetadata,
  BadRequestException,
} from '@nestjs/common';

@Injectable()
export class CustomParseIntPipe
  implements PipeTransform<string | number, number>
{
  transform(value: string | number, metadata: ArgumentMetadata): number {
    const stringValue =
      typeof value === 'string' ? value.trim() : String(value);

    // Reject non-numeric characters, decimal points, negative signs
    if (!/^\d+$/.test(stringValue)) {
      throw new BadRequestException(
        `Validation failed: "${value}" is not a valid integer ID. Only positive whole numbers are accepted.`,
      );
    }

    const parsed = parseInt(stringValue, 10);

    if (isNaN(parsed) || parsed <= 0) {
      throw new BadRequestException(
        `Validation failed: ID must be a positive integer greater than zero (received ${value}).`,
      );
    }

    return parsed;
  }
}
