import { SetMetadata } from '@nestjs/common';

export const OWNERSHIP_PARAM_KEY = 'ownershipParam';
export const CheckOwnership = (paramName = 'userId') =>
  SetMetadata(OWNERSHIP_PARAM_KEY, paramName);
