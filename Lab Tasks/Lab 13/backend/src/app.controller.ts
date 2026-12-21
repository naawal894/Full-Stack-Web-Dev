import { Controller, Get, Req } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator';
import { CurrentUser, AuthUser } from './common/decorators/current-user.decorator';
import { PipelineRequest } from './common/middleware/request-context.middleware';

@Controller()
export class AppController {
  @Get()
  @Public()
  getRoot() {
    return {
      name: 'ETHNC E-Commerce Store REST API (Lab 9)',
      status: 'online',
      version: '1.0.0',
      course: 'Full Stack Web Development (CS-301L)',
      student: 'Nawal Fateh',
      rollNumber: '242211',
      university: 'Air University, Islamabad',
      features: [
        'NestJS Request Lifecycle Pipeline (Middleware -> Guards -> Interceptors -> Pipes -> Handler -> Filter)',
        'JWT Authentication (Bearer Tokens via JwtAuthGuard & JwtStrategy)',
        'Bcrypt Password Hashing (10 rounds)',
        'Role-Based Access Control (RolesGuard: Admin & Customer)',
        'Resource Ownership Protection (OwnershipGuard & Controller Checks)',
        'Class-Validator DTO Validation & ParseIntPipe Transformation',
      ],
      endpoints: {
        pipeline: {
          publicTrace: 'GET /pipeline (Public)',
          authenticatedTrace: 'GET /pipeline/auth (Bearer Auth)',
        },
        auth: {
          register: 'POST /auth/register',
          login: 'POST /auth/login',
          profile: 'GET /auth/profile (Bearer Auth)',
          me: 'GET /auth/me (Bearer Auth)',
        },
        products: {
          list: 'GET /products (Public)',
          details: 'GET /products/:id (Public)',
          create: 'POST /products (Admin Only)',
          update: 'PATCH /products/:id (Admin Only)',
          delete: 'DELETE /products/:id (Admin Only)',
          review: 'POST /products/:id/reviews (Auth Required)',
        },
        users: {
          list: 'GET /users (Admin Only)',
          getProfile: 'GET /users/:id (Admin or Self)',
          signup: 'POST /users/signup (Public)',
          login: 'POST /users/login (Public)',
          update: 'PUT /users/:id (Admin or Self)',
          delete: 'DELETE /users/:id (Admin Only)',
        },
        cart: {
          getMyCart: 'GET /cart (Bearer Auth)',
          addToMyCart: 'POST /cart (Bearer Auth)',
          updateMyCart: 'PATCH /cart (Bearer Auth)',
          clearMyCart: 'DELETE /cart/clear (Bearer Auth)',
          getCartById: 'GET /cart/:userId (Admin or Self)',
          addItemById: 'POST /cart/:userId (Admin or Self)',
          updateItemById: 'PATCH /cart/:userId (Admin or Self)',
          removeItemById: 'DELETE /cart/:userId/item/:productId (Admin or Self)',
          applyCoupon: 'POST /cart/:userId/coupon (Admin or Self)',
          clearCartById: 'DELETE /cart/:userId/clear (Admin or Self)',
        },
        orders: {
          create: 'POST /orders (Bearer Auth)',
          list: 'GET /orders (Admin sees all, Customer sees own)',
          myOrders: 'GET /orders/my-orders (Bearer Auth)',
          userOrders: 'GET /orders/user/:userId (Admin or Self)',
          details: 'GET /orders/:id (Admin or Order Owner)',
          updateStatus: 'PATCH /orders/:id/status (Admin Only)',
          cancel: 'DELETE /orders/:id (Admin or Order Owner)',
        },
        health: 'GET /health',
      },
      seededAccounts: [
        { role: 'Admin', email: 'admin@ethnc.com', password: 'Admin123!' },
        { role: 'Customer', email: 'nawal@example.com', password: 'Password123!' },
        { role: 'Customer', email: 'hamza@example.com', password: 'Customer123!' },
      ],
    };
  }

  @Get(['health', 'api/health'])
  @Public()
  getHealth() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }

  @Get('pipeline')
  @Public()
  getPublicPipeline(@Req() req: PipelineRequest) {
    return {
      flow: 'Incoming Request -> Middleware -> Guards -> Interceptors (Pre) -> Pipes -> Controller -> Interceptors (Post) -> Outgoing Response (or ExceptionFilter on error)',
      requestId: req.requestId,
      executedStagesBeforeResponse: req.pipelineTrace || [],
    };
  }

  @Get('pipeline/auth')
  getAuthenticatedPipeline(
    @Req() req: PipelineRequest,
    @CurrentUser() user: AuthUser,
  ) {
    return {
      flow: 'Incoming Request -> Middleware -> JwtAuthGuard -> RolesGuard -> Interceptors (Pre) -> Pipes -> Controller -> Interceptors (Post) -> Outgoing Response',
      requestId: req.requestId,
      authenticatedUser: user,
      executedStagesBeforeResponse: req.pipelineTrace || [],
    };
  }
}
