import { Controller, Get, UseGuards } from '@nestjs/common';
import { Role } from '../common/constants';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { UsersService } from './users.service';

@Controller('api/users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('technicians')
  @Roles(Role.DISPATCHER)
  async getTechnicians() {
    const technicians = await this.usersService.getUsersByRole(Role.TECHNICIAN);
    return technicians.map(
      ({ id, fullName, email, supportedCategoryIds }) => ({
        id,
        fullName,
        email,
        supportedCategoryIds,
      }),
    );
  }
}
