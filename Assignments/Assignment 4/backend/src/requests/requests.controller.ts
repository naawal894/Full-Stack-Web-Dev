import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Role } from '../common/constants';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CustomParseIntPipe } from '../common/pipes/parse-int.pipe';
import { AssignRequestDto } from './dto/assign-request.dto';
import { CreateRequestDto } from './dto/create-request.dto';
import { FeedbackDto } from './dto/feedback.dto';
import { QueryRequestsDto } from './dto/query-requests.dto';
import { ReopenRequestDto } from './dto/reopen-request.dto';
import { ResolveRequestDto } from './dto/resolve-request.dto';
import { UpdateRequestDto } from './dto/update-request.dto';
import { RequestsService } from './requests.service';

@Controller('api/requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Post()
  @Roles(Role.REQUESTER)
  @HttpCode(HttpStatus.CREATED)
  create(@Req() req: any, @Body() dto: CreateRequestDto) {
    const userId = req.user.userId ?? req.user.id;
    return this.requestsService.create(userId, dto);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  findAll(@Req() req: any, @Query() query: QueryRequestsDto) {
    const userId = req.user.userId ?? req.user.id;
    return this.requestsService.findAll(userId, req.user.role, query);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  findOne(
    @Param('id', CustomParseIntPipe) id: number,
    @Req() req: any,
  ) {
    const userId = req.user.userId ?? req.user.id;
    return this.requestsService.findOne(id, userId, req.user.role);
  }

  @Patch(':id')
  @Roles(Role.REQUESTER)
  @HttpCode(HttpStatus.OK)
  update(
    @Param('id', CustomParseIntPipe) id: number,
    @Req() req: any,
    @Body() dto: UpdateRequestDto,
  ) {
    const userId = req.user.userId ?? req.user.id;
    return this.requestsService.update(id, userId, dto);
  }

  @Post(':id/cancel')
  @Roles(Role.REQUESTER)
  @HttpCode(HttpStatus.OK)
  cancel(
    @Param('id', CustomParseIntPipe) id: number,
    @Req() req: any,
  ) {
    const userId = req.user.userId ?? req.user.id;
    return this.requestsService.cancel(id, userId);
  }

  @Post(':id/assign')
  @Roles(Role.DISPATCHER)
  @HttpCode(HttpStatus.OK)
  assign(
    @Param('id', CustomParseIntPipe) id: number,
    @Req() req: any,
    @Body() dto: AssignRequestDto,
  ) {
    const userId = req.user.userId ?? req.user.id;
    return this.requestsService.assign(id, dto, userId);
  }

  @Post(':id/start')
  @Roles(Role.TECHNICIAN)
  @HttpCode(HttpStatus.OK)
  start(
    @Param('id', CustomParseIntPipe) id: number,
    @Req() req: any,
  ) {
    const userId = req.user.userId ?? req.user.id;
    return this.requestsService.start(id, userId);
  }

  @Post(':id/resolve')
  @Roles(Role.TECHNICIAN)
  @HttpCode(HttpStatus.OK)
  resolve(
    @Param('id', CustomParseIntPipe) id: number,
    @Req() req: any,
    @Body() dto: ResolveRequestDto,
  ) {
    const userId = req.user.userId ?? req.user.id;
    return this.requestsService.resolve(id, userId, dto);
  }

  @Post(':id/close')
  @Roles(Role.REQUESTER)
  @HttpCode(HttpStatus.OK)
  close(
    @Param('id', CustomParseIntPipe) id: number,
    @Req() req: any,
  ) {
    const userId = req.user.userId ?? req.user.id;
    return this.requestsService.close(id, userId);
  }

  @Post(':id/reopen')
  @Roles(Role.REQUESTER)
  @HttpCode(HttpStatus.OK)
  reopen(
    @Param('id', CustomParseIntPipe) id: number,
    @Req() req: any,
    @Body() dto: ReopenRequestDto,
  ) {
    const userId = req.user.userId ?? req.user.id;
    return this.requestsService.reopen(id, userId, dto);
  }

  @Post(':id/feedback')
  @Roles(Role.REQUESTER)
  @HttpCode(HttpStatus.CREATED)
  submitFeedback(
    @Param('id', CustomParseIntPipe) id: number,
    @Req() req: any,
    @Body() dto: FeedbackDto,
  ) {
    const userId = req.user.userId ?? req.user.id;
    return this.requestsService.submitFeedback(id, userId, dto);
  }
}
