import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { INestApplication } from '@nestjs/common';

const TEST_PORT = 3399;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

async function request(
  method: string,
  path: string,
  body?: any,
  token?: string,
): Promise<{ status: number; data: any }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data: any;
  const text = await res.text();
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }

  return { status: res.status, data };
}

let passedTests = 0;
let failedTests = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    console.log(`  [PASS] ${testName}`);
    passedTests++;
  } else {
    console.error(`  [FAIL] ${testName}${detail ? ' -> ' + detail : ''}`);
    failedTests++;
  }
}

async function runTests() {
  console.log('=============================================================');
  console.log(' Starting Lab 9 Auth & RBAC E2E Verification Suite');
  console.log('=============================================================');

  const app: INestApplication = await NestFactory.create(AppModule, {
    logger: false,
  });
  await app.listen(TEST_PORT);

  try {
    // 1. Root & Health Check
    console.log('\n--- 1. Service Health & Discovery ---');
    const rootRes = await request('GET', '/');
    assert(rootRes.status === 200, 'GET / returns 200 OK');
    assert(rootRes.data.version === '1.0.0', 'Root metadata reflects Lab 9 API');

    const healthRes = await request('GET', '/health');
    assert(healthRes.status === 200 && healthRes.data.status === 'ok', 'GET /health returns status ok');

    // 2. Public Catalog Access
    console.log('\n--- 2. Public Catalog Browsing (No Auth Required) ---');
    const productsRes = await request('GET', '/products');
    assert(productsRes.status === 200 && Array.isArray(productsRes.data), 'GET /products allows public browsing');
    assert(productsRes.data.length >= 8, 'Catalog has at least 8 seeded couture products');

    const singleProdRes = await request('GET', '/products/1');
    assert(singleProdRes.status === 200 && singleProdRes.data.id === 1, 'GET /products/1 returns product details');

    // 3. Unauthorized Protection (Missing Token)
    console.log('\n--- 3. Protected Endpoints Reject Unauthenticated Access ---');
    const unauthPostProd = await request('POST', '/products', { name: 'Test', price: 100, category: 'Test' });
    assert(unauthPostProd.status === 401, 'POST /products without token returns 401 Unauthorized');

    const unauthCart = await request('GET', '/cart');
    assert(unauthCart.status === 401, 'GET /cart without token returns 401 Unauthorized');

    const unauthOrders = await request('GET', '/orders');
    assert(unauthOrders.status === 401, 'GET /orders without token returns 401 Unauthorized');

    const unauthUsers = await request('GET', '/users');
    assert(unauthUsers.status === 401, 'GET /users without token returns 401 Unauthorized');

    // 4. Authentication (Login & JWT Generation)
    console.log('\n--- 4. Authentication & Credentials Verification ---');
    const adminLogin = await request('POST', '/auth/login', {
      email: 'admin@ethnc.com',
      password: 'Admin123!',
    });
    assert(adminLogin.status === 200, 'Admin login succeeds with 200 OK');
    assert(Boolean(adminLogin.data.access_token), 'Admin login yields valid JWT access_token');
    assert(adminLogin.data.user.role === 'admin', 'Admin user payload contains role "admin"');
    const adminToken = adminLogin.data.access_token;

    const custLogin1 = await request('POST', '/auth/login', {
      email: 'nawal@example.com',
      password: 'Password123!',
    });
    assert(custLogin1.status === 200, 'Customer 1 (Nawal) login succeeds');
    assert(custLogin1.data.user.role === 'customer', 'Customer 1 payload contains role "customer"');
    const cust1Token = custLogin1.data.access_token;
    const cust1Id = custLogin1.data.user.id;

    const custLogin2 = await request('POST', '/auth/login', {
      email: 'hamza@example.com',
      password: 'Customer123!',
    });
    assert(custLogin2.status === 200, 'Customer 2 (Hamza) login succeeds');
    const cust2Token = custLogin2.data.access_token;
    const cust2Id = custLogin2.data.user.id;

    const invalidLogin = await request('POST', '/auth/login', {
      email: 'nawal@example.com',
      password: 'WrongPassword!',
    });
    assert(invalidLogin.status === 401, 'Login with incorrect password returns 401 Unauthorized');

    // 5. Auth Profile
    console.log('\n--- 5. User Profile via Token ---');
    const profileRes = await request('GET', '/auth/profile', undefined, cust1Token);
    assert(profileRes.status === 200, 'GET /auth/profile returns 200 with Bearer token');
    assert(profileRes.data.profile.email === 'nawal@example.com', 'Profile matches authenticated identity');

    // 6. Role-Based Access Control on Catalog (Admin vs Customer)
    console.log('\n--- 6. Role-Based Authorization: Catalog Management ---');
    const custCreateProd = await request(
      'POST',
      '/products',
      { name: 'Illegal Dress', price: 5000, category: 'Luxury' },
      cust1Token,
    );
    assert(custCreateProd.status === 403, 'Customer attempting POST /products returns 403 Forbidden');

    const adminCreateProd = await request(
      'POST',
      '/products',
      { name: 'Admin Silk Tunic', price: 7500, category: 'Luxury Festive', stock: 15 },
      adminToken,
    );
    assert(adminCreateProd.status === 201, 'Admin attempting POST /products succeeds with 201 Created');
    const newProdId = adminCreateProd.data.id;

    const adminUpdateProd = await request(
      'PATCH',
      `/products/${newProdId}`,
      { price: 6990 },
      adminToken,
    );
    assert(adminUpdateProd.status === 200 && adminUpdateProd.data.price === 6990, 'Admin can PATCH product price');

    // 7. Product Review (Authenticated Customer)
    console.log('\n--- 7. Product Reviews with Auto-Bound Identity ---');
    const reviewRes = await request(
      'POST',
      `/products/${newProdId}/reviews`,
      { rating: 5, comment: 'Breathtaking embroidery and luxurious silk!' },
      cust1Token,
    );
    assert(reviewRes.status === 201, 'Authenticated customer can submit product review');
    assert(reviewRes.data.review.reviewerName === 'Nawal Fateh', 'Review auto-binds authenticated customer name');

    // 8. Shopping Cart Authorization & Ownership Isolation
    console.log('\n--- 8. Cart Authorization & Ownership Protection ---');
    const addToCartRes = await request(
      'POST',
      `/cart/${cust1Id}`,
      { productId: newProdId, quantity: 1, size: 'M', color: 'Default' },
      cust1Token,
    );
    assert(addToCartRes.status === 201, 'Customer 1 adds item to their own cart');

    // Customer 2 tries to view Customer 1's cart -> 403 Forbidden
    const crossCartView = await request('GET', `/cart/${cust1Id}`, undefined, cust2Token);
    assert(crossCartView.status === 403, 'Customer 2 viewing Customer 1 cart returns 403 Forbidden');

    // Customer 2 tries to add item to Customer 1's cart -> 403 Forbidden
    const crossCartAdd = await request(
      'POST',
      `/cart/${cust1Id}`,
      { productId: 1, quantity: 1 },
      cust2Token,
    );
    assert(crossCartAdd.status === 403, 'Customer 2 modifying Customer 1 cart returns 403 Forbidden');

    // Admin CAN inspect Customer 1's cart (Admin override)
    const adminCartView = await request('GET', `/cart/${cust1Id}`, undefined, adminToken);
    assert(adminCartView.status === 200, 'Admin can view Customer 1 cart');

    // Apply Coupon
    const couponRes = await request(
      'POST',
      `/cart/${cust1Id}/coupon`,
      { code: 'ETHNC10' },
      cust1Token,
    );
    assert(couponRes.status === 201 && couponRes.data.discountPercentage === 10, 'Customer applies valid coupon "ETHNC10"');

    // 9. Orders Checkout & Ownership Protection
    console.log('\n--- 9. Orders Authorization & Fulfillment Workflow ---');
    const checkoutRes = await request(
      'POST',
      '/orders',
      {
        userId: cust1Id,
        shippingAddress: {
          fullName: 'Nawal Fateh',
          phone: '+92 300 1234567',
          address: 'House 12, Street 4, E-9',
          city: 'Islamabad',
          province: 'Federal Capital',
        },
        paymentMethod: 'Cash on Delivery (COD)',
      },
      cust1Token,
    );
    assert(checkoutRes.status === 201, 'Customer 1 successfully checks out and places order');
    const orderId = checkoutRes.data.id;
    assert(checkoutRes.data.status === 'Confirmed', 'Order initializes in "Confirmed" status');

    // Customer 2 tries to view Customer 1's order -> 403 Forbidden
    const crossOrderView = await request('GET', `/orders/${orderId}`, undefined, cust2Token);
    assert(crossOrderView.status === 403, 'Customer 2 attempting to view Customer 1 order returns 403 Forbidden');

    // Customer 1 tries to change status to Shipped -> 403 Forbidden (Admin only!)
    const illegalStatusChange = await request(
      'PATCH',
      `/orders/${orderId}/status`,
      { status: 'Shipped' },
      cust1Token,
    );
    assert(illegalStatusChange.status === 403, 'Customer cannot update order fulfillment status (403 Forbidden)');

    // Admin updates order status to Shipped -> 200 OK
    const adminStatusUpdate = await request(
      'PATCH',
      `/orders/${orderId}/status`,
      { status: 'Shipped' },
      adminToken,
    );
    assert(adminStatusUpdate.status === 200 && adminStatusUpdate.data.status === 'Shipped', 'Admin updates order status to "Shipped"');

    // Customer 1 cancels own order -> 200 OK
    const cancelRes = await request('DELETE', `/orders/${orderId}`, undefined, cust1Token);
    assert(cancelRes.status === 200 && cancelRes.data.order.status === 'Cancelled', 'Customer cancels their own order, inventory restored');

    // 10. User Management RBAC
    console.log('\n--- 10. User Management RBAC (Admin vs Customer) ---');
    const custGetAllUsers = await request('GET', '/users', undefined, cust1Token);
    assert(custGetAllUsers.status === 403, 'Customer attempting GET /users returns 403 Forbidden');

    const adminGetAllUsers = await request('GET', '/users', undefined, adminToken);
    assert(adminGetAllUsers.status === 200 && Array.isArray(adminGetAllUsers.data), 'Admin successfully retrieves all registered users');

    console.log('\n=============================================================');
    console.log(` Summary: ${passedTests} PASSED, ${failedTests} FAILED`);
    console.log('=============================================================');

    if (failedTests > 0) {
      process.exitCode = 1;
    }
  } finally {
    await app.close();
  }
}

runTests().catch((err) => {
  console.error('Fatal error running test suite:', err);
  process.exitCode = 1;
});
