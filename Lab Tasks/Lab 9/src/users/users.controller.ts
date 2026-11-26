import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  UseGuards,
  ForbiddenException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthService } from '../auth/auth.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Role } from '../common/constants';

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    @Inject(forwardRef(() => AuthService))
    private readonly authService: AuthService,
  ) {}

  @Get()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  findAll() {
    return this.usersService.findAll();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id') id: string, @CurrentUser() currentUser: AuthUser) {
    const targetId = Number(id);
    if (currentUser.role !== Role.ADMIN && currentUser.userId !== targetId) {
      throw new ForbiddenException(
        'Access denied: You can only view your own user profile',
      );
    }
    return this.usersService.findOne(targetId);
  }

  @Post('signup')
  signup(@Body() body: any) {
    return this.authService.register(body);
  }

  @Post('login')
  login(@Body() body: any) {
    return this.authService.login(body);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  update(
    @Param('id') id: string,
    @Body() body: any,
    @CurrentUser() currentUser: AuthUser,
  ) {
    const targetId = Number(id);
    if (currentUser.role !== Role.ADMIN && currentUser.userId !== targetId) {
      throw new ForbiddenException(
        'Access denied: You can only update your own user profile',
      );
    }

    if (body.role && currentUser.role !== Role.ADMIN) {
      delete body.role;
    }

    return this.usersService.update(targetId, body);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  remove(@Param('id') id: string) {
    return this.usersService.remove(Number(id));
  }
}
