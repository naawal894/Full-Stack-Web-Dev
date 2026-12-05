import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { DashboardResponse, DashboardService } from './dashboard.service';

@Controller('api/dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  @UseGuards(JwtAuthGuard)
  getDashboard(@Req() req: any): Promise<DashboardResponse> {
    const userId = req.user?.id ?? req.user?.userId ?? req.user?.sub;
    const role = req.user?.role;
    return this.dashboardService.getDashboard(userId, role);
  }
}
