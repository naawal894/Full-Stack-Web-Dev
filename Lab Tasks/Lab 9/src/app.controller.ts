import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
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
        'JWT Authentication (Bearer Tokens)',
        'Bcrypt Password Hashing (10 rounds)',
        'Role-Based Access Control (Admin & Customer)',
        'Resource Ownership Protection (Carts, Orders, Profiles)',
      ],
      endpoints: {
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

  @Get('health')
  getHealth() {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }
}
