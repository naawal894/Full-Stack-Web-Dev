import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { ResponseInterceptor } from '../src/common/interceptors/response.interceptor';
import { FIXFLOW_STORE, Role, Priority, RequestStatus } from '../src/common/constants';
import { IFixFlowStore } from '../src/common/interfaces/storage.interface';
import { populateSeedData } from '../src/common/seed-data';

interface ApiResponse<T = any> {
  success?: boolean;
  data?: T;
  requestId?: string;
  statusCode?: number;
  message?: string | string[];
  error?: string;
}

let baseUrl = '';
let store: IFixFlowStore;

async function request(
  path: string,
  options: {
    method?: string;
    token?: string;
    body?: any;
    headers?: Record<string, string>;
  } = {},
): Promise<{ status: number; headers: Headers; body: ApiResponse }> {
  const url = `${baseUrl}${path}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  let parsed: any;
  const text = await res.text();
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = { raw: text };
  }

  return {
    status: res.status,
    headers: res.headers,
    body: parsed,
  };
}

let passedTests = 0;
let failedTests = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    passedTests++;
    console.log(`  [PASS] ${message}`);
  } else {
    failedTests++;
    console.error(`  [FAIL] ${message}`);
  }
}

async function runAcceptanceTests() {
  console.log('\n============================================================');
  console.log('         FixFlow Acceptance Scenarios Verification          ');
  console.log('============================================================\n');

  // 1. Boot NestJS app
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      transformOptions: { enableImplicitConversion: false },
    }),
  );
  app.useGlobalInterceptors(new ResponseInterceptor());

  store = app.get<IFixFlowStore>(FIXFLOW_STORE);
  await populateSeedData(store, true);

  const server = await app.listen(0);
  const port = server.address().port;
  baseUrl = `http://localhost:${port}`;
  console.log(`FixFlow test server running at ${baseUrl}\n`);

  try {
    // ----------------------------------------------------
    // Scenario 1: Registration and Authentication
    // ----------------------------------------------------
    console.log('--- Scenario 1: Registration, Login & Role Escalation Protection ---');
    const uniqueEmail = `testuser_${Date.now()}@university.edu`;

    // 1.1 Successful Registration
    const regRes = await request('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'New Requester',
        email: uniqueEmail,
        password: 'Password1',
      },
    });
    assert(regRes.status === 201, 'Registration returns 201 Created');
    assert(regRes.body.data?.email === uniqueEmail, 'Registered user email normalized and returned');
    assert(regRes.body.data?.role === Role.REQUESTER, 'Registered user assigned REQUESTER role');
    assert(!regRes.body.data?.passwordHash, 'Password hash is NOT exposed in response');

    // 1.2 Reject Duplicate Email
    const dupRes = await request('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Duplicate User',
        email: uniqueEmail.toUpperCase(), // Test case normalization
        password: 'Password1',
      },
    });
    assert(dupRes.status === 409, 'Duplicate email registration rejected with 409 Conflict');

    // 1.3 Reject Role Escalation Attempt (passing role in register body)
    const escRes = await request('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Attacker User',
        email: `attacker_${Date.now()}@university.edu`,
        password: 'Password1',
        role: 'DISPATCHER',
      },
    });
    assert(escRes.status === 400, 'Attempted role escalation rejected with 400 (forbidden field)');

    // 1.4 Reject Incorrect Password
    const badLoginRes = await request('/api/auth/login', {
      method: 'POST',
      body: {
        email: uniqueEmail,
        password: 'WrongPassword99',
      },
    });
    assert(badLoginRes.status === 401, 'Incorrect password rejected with 401 Unauthorized');

    // 1.5 Successful Logins for all roles
    const reqLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: '242211@students.au.edu.pk', password: 'Password1' },
    });
    assert(reqLogin.status === 200 && !!reqLogin.body.data?.access_token, 'Requester login returns JWT token');
    const requesterToken = reqLogin.body.data.access_token;

    const techLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'ali@university.edu', password: 'Password1' },
    });
    assert(techLogin.status === 200 && !!techLogin.body.data?.access_token, 'Technician login returns JWT token');
    const techToken = techLogin.body.data.access_token;

    const tech2Login = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'usman@university.edu', password: 'Password1' },
    });
    const tech2Token = tech2Login.body.data.access_token;

    const dispLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'dispatcher@university.edu', password: 'Password1' },
    });
    assert(dispLogin.status === 200 && !!dispLogin.body.data?.access_token, 'Dispatcher login returns JWT token');
    const dispatcherToken = dispLogin.body.data.access_token;

    const saraLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'sara@university.edu', password: 'Password1' },
    });
    const saraToken = saraLogin.body.data.access_token;

    // ----------------------------------------------------
    // Scenario 2: Tokens, Roles & Record Ownership
    // ----------------------------------------------------
    console.log('\n--- Scenario 2: Access Control, Roles & Record Ownership ---');

    // 2.1 Missing Token
    const noTokenRes = await request('/api/categories');
    assert(noTokenRes.status === 401, 'Request without token rejected with 401');

    // 2.2 Invalid Token
    const badTokenRes = await request('/api/categories', {
      headers: { Authorization: 'Bearer thisisobviouslyaninvalidjwttoken' },
    });
    assert(badTokenRes.status === 401, 'Request with invalid token rejected with 401');

    // 2.3 Cross-role operation: Requester cannot manage categories
    const reqCreateCatRes = await request('/api/categories', {
      method: 'POST',
      token: requesterToken,
      body: { name: 'Unauthorized Cat', description: 'This should fail completely' },
    });
    assert(reqCreateCatRes.status === 403, 'Requester attempting category creation rejected with 403 Forbidden');

    // 2.4 Record Ownership: Sara cannot access Ahmad\'s request details
    const saraAccessAhmadReq = await request('/api/requests/1', {
      token: saraToken,
    });
    assert(saraAccessAhmadReq.status === 403, 'Sara accessing Ahmad\'s request rejected with 403 Forbidden');

    // ----------------------------------------------------
    // Scenario 3: Complete Request Lifecycle
    // ----------------------------------------------------
    console.log('\n--- Scenario 3: Full Lifecycle (OPEN -> ASSIGNED -> IN_PROGRESS -> RESOLVED -> CLOSED) & Feedback ---');

    // 3.1 Requester creates request
    const createReqRes = await request('/api/requests', {
      method: 'POST',
      token: requesterToken,
      body: {
        title: 'Leaking pipe under sink',
        description: 'Significant water pooling underneath the kitchen sink in staff lounge.',
        categoryId: 2, // Plumbing
        building: 'Student Center',
        room: 'Lounge 101',
        priority: Priority.HIGH,
      },
    });
    assert(createReqRes.status === 201, 'Requester creates request -> 201 Created');
    const testReqId = createReqRes.body.data.id;
    assert(createReqRes.body.data.status === RequestStatus.OPEN, 'Initial status is OPEN');

    // 3.2 Dispatcher assigns to eligible technician Ali (supports category 2)
    const assignRes = await request(`/api/requests/${testReqId}/assign`, {
      method: 'POST',
      token: dispatcherToken,
      body: { technicianId: 3 }, // Ali Hassan
    });
    assert(assignRes.status === 200, 'Dispatcher assigns to eligible technician -> 200 OK');
    assert(assignRes.body.data.status === RequestStatus.ASSIGNED, 'Status changed to ASSIGNED');

    // 3.3 Assigned technician starts work
    const startRes = await request(`/api/requests/${testReqId}/start`, {
      method: 'POST',
      token: techToken,
    });
    assert(startRes.status === 200, 'Assigned technician starts work -> 200 OK');
    assert(startRes.body.data.status === RequestStatus.IN_PROGRESS, 'Status changed to IN_PROGRESS');

    // 3.4 Assigned technician completes with resolution note
    const resolveRes = await request(`/api/requests/${testReqId}/resolve`, {
      method: 'POST',
      token: techToken,
      body: { resolutionNote: 'Replaced worn rubber seal on P-trap and tested water flow for 10 minutes.' },
    });
    assert(resolveRes.status === 200, 'Assigned technician resolves job -> 200 OK');
    assert(resolveRes.body.data.status === RequestStatus.RESOLVED, 'Status changed to RESOLVED');
    assert(resolveRes.body.data.resolutionNote?.length >= 20, 'Resolution note recorded');

    // 3.5 Owner confirms and closes
    const closeRes = await request(`/api/requests/${testReqId}/close`, {
      method: 'POST',
      token: requesterToken,
    });
    assert(closeRes.status === 200, 'Requester confirms completion -> 200 OK');
    assert(closeRes.body.data.status === RequestStatus.CLOSED, 'Status changed to CLOSED');

    // 3.6 Owner submits feedback
    const feedbackRes = await request(`/api/requests/${testReqId}/feedback`, {
      method: 'POST',
      token: requesterToken,
      body: { rating: 5, comment: 'Fast response and excellent repair!' },
    });
    assert(feedbackRes.status === 201, 'Requester submits feedback on CLOSED request -> 201 Created');
    assert(feedbackRes.body.data.rating === 5, 'Feedback rating saved accurately');

    // ----------------------------------------------------
    // Scenario 4: Validation Edge Cases
    // ----------------------------------------------------
    console.log('\n--- Scenario 4: Input Validation & Constraint Rejections ---');

    // 4.1 Short description (< 20 chars)
    const shortDescRes = await request('/api/requests', {
      method: 'POST',
      token: requesterToken,
      body: {
        title: 'Valid Title Here',
        description: 'Too short',
        categoryId: 1,
        building: 'Block A',
        room: '101',
        priority: Priority.MEDIUM,
      },
    });
    assert(shortDescRes.status === 400, 'Short description (< 20 chars) rejected with 400');

    // 4.2 Unknown body field
    const unknownFieldRes = await request('/api/requests', {
      method: 'POST',
      token: requesterToken,
      body: {
        title: 'Valid Title Here',
        description: 'This is a long enough valid description for testing.',
        categoryId: 1,
        building: 'Block A',
        room: '101',
        priority: Priority.MEDIUM,
        extraUnauthorizedField: 'malicious',
      },
    });
    assert(unknownFieldRes.status === 400, 'Unknown body field rejected with 400 (forbidNonWhitelisted)');

    // 4.3 Malformed route ID
    const malformedIdRes = await request('/api/requests/not-a-number', {
      token: requesterToken,
    });
    assert(malformedIdRes.status === 400, 'Malformed route ID rejected with 400 Bad Request');

    const negativeIdRes = await request('/api/requests/-5', {
      token: requesterToken,
    });
    assert(negativeIdRes.status === 400, 'Negative route ID rejected with 400 Bad Request');

    // 4.4 Invalid Enum Value
    const invalidEnumRes = await request('/api/requests', {
      method: 'POST',
      token: requesterToken,
      body: {
        title: 'Valid Title Here',
        description: 'This is a long enough valid description for testing.',
        categoryId: 1,
        building: 'Block A',
        room: '101',
        priority: 'ULTRA_CRITICAL',
      },
    });
    assert(invalidEnumRes.status === 400, 'Invalid enum value for priority rejected with 400');

    // 4.5 Invalid pagination values (limit > 50, page < 1)
    const badPageRes = await request('/api/requests?page=0', {
      token: requesterToken,
    });
    assert(badPageRes.status === 400, 'Pagination page < 1 rejected with 400');

    const badLimitRes = await request('/api/requests?limit=99', {
      token: requesterToken,
    });
    assert(badLimitRes.status === 400, 'Pagination limit > 50 rejected with 400');

    // ----------------------------------------------------
    // Scenario 5: Capacity & Category Compatibility Limits
    // ----------------------------------------------------
    console.log('\n--- Scenario 5: Capacity Limits (5 Active per Requester, 3 Active per Tech) & Category Compatibility ---');

    // 5.1 Unsupported Category Assignment
    // Ali Hassan (Tech 3) only supports categories [1, 2]. Request 1 is category 3 (IT Support).
    const unsuppCatRes = await request('/api/requests/1/assign', {
      method: 'POST',
      token: dispatcherToken,
      body: { technicianId: 3 }, // Ali Hassan
    });
    assert(unsuppCatRes.status === 400, 'Assigning unsupported category rejected with 400');

    // 5.2 Requester Active Request Limit (Max 5 active)
    // Sara currently has Request 2 (ASSIGNED). Let's create requests until she has 5 active, then test 6th.
    const saraActiveCount = (await store.getRequests()).filter(
      r => r.requesterId === 2 && r.status !== RequestStatus.CLOSED && r.status !== RequestStatus.CANCELLED
    ).length;

    for (let i = saraActiveCount; i < 5; i++) {
      const res = await request('/api/requests', {
        method: 'POST',
        token: saraToken,
        body: {
          title: `Sara Test Active Request ${i + 1}`,
          description: `Detailed description for active request capacity test number ${i + 1}.`,
          categoryId: 1,
          building: 'Academic Block',
          room: `Room ${i + 1}`,
          priority: Priority.LOW,
        },
      });
      assert(res.status === 201, `Sara creates active request ${i + 1}/5`);
    }

    // Attempting 6th active request
    const sixthReqRes = await request('/api/requests', {
      method: 'POST',
      token: saraToken,
      body: {
        title: 'Sara Sixth Active Request',
        description: 'This sixth active request must be rejected under the capacity rules.',
        categoryId: 1,
        building: 'Academic Block',
        room: 'Room 6',
        priority: Priority.LOW,
      },
    });
    assert(sixthReqRes.status === 409, 'Sixth active request rejected with 409 Conflict');

    // 5.3 Technician Active Jobs Limit (Max 3 ASSIGNED or IN_PROGRESS)
    // Ali currently has Request 2 (ASSIGNED) and Request 3 (IN_PROGRESS). Total = 2.
    // Create one more request and assign to Ali to reach 3.
    const reqForAli = await request('/api/requests', {
      method: 'POST',
      token: requesterToken,
      body: {
        title: 'Third job for Ali Hassan',
        description: 'Detailed description for testing technician capacity limit of three concurrent jobs.',
        categoryId: 1,
        building: 'Eng Block',
        room: 'Lab 1',
        priority: Priority.MEDIUM,
      },
    });
    const aliJob3Id = reqForAli.body.data.id;
    const assign3Res = await request(`/api/requests/${aliJob3Id}/assign`, {
      method: 'POST',
      token: dispatcherToken,
      body: { technicianId: 3 },
    });
    assert(assign3Res.status === 200, 'Ali assigned 3rd active job -> now at capacity (3)');

    // Now try to assign a 4th job to Ali
    const reqForAli4 = await request('/api/requests', {
      method: 'POST',
      token: requesterToken,
      body: {
        title: 'Fourth job attempt for Ali',
        description: 'Detailed description to verify that fourth active job assignment is rejected.',
        categoryId: 1,
        building: 'Eng Block',
        room: 'Lab 2',
        priority: Priority.MEDIUM,
      },
    });
    const aliJob4Id = reqForAli4.body.data.id;
    const assign4Res = await request(`/api/requests/${aliJob4Id}/assign`, {
      method: 'POST',
      token: dispatcherToken,
      body: { technicianId: 3 },
    });
    assert(assign4Res.status === 409, 'Fourth active job for technician rejected with 409 Conflict');

    // ----------------------------------------------------
    // Scenario 6: Workflow State Transition Enforcements
    // ----------------------------------------------------
    console.log('\n--- Scenario 6: Invalid Transitions & Unauthorized Actor Rejections ---');

    // 6.1 Reject completion before starting (ASSIGNED -> RESOLVED)
    // Request 2 is ASSIGNED to Ali. Try to resolve without starting.
    const prematureResolve = await request('/api/requests/2/resolve', {
      method: 'POST',
      token: techToken,
      body: { resolutionNote: 'Trying to resolve without starting first.' },
    });
    assert(prematureResolve.status === 409, 'Resolving ASSIGNED request before starting rejected with 409');

    // 6.2 Reject actions by unassigned technician
    // Request 3 is assigned to Ali. Usman (tech2) tries to resolve it.
    const wrongTechAction = await request('/api/requests/3/resolve', {
      method: 'POST',
      token: tech2Token,
      body: { resolutionNote: 'Unassigned technician trying to resolve someone else\'s job.' },
    });
    assert(wrongTechAction.status === 403, 'Action by unassigned technician rejected with 403 Forbidden');

    // 6.3 Reject edit after assignment
    const editAssigned = await request('/api/requests/2', {
      method: 'PATCH',
      token: saraToken,
      body: { title: 'Updated Title After Assignment' },
    });
    assert(editAssigned.status === 409, 'Editing an assigned request rejected with 409 Conflict');

    // 6.4 Reject cancellation after assignment
    const cancelAssigned = await request('/api/requests/2/cancel', {
      method: 'POST',
      token: saraToken,
    });
    assert(cancelAssigned.status === 409, 'Cancelling an assigned request rejected with 409 Conflict');

    // ----------------------------------------------------
    // Scenario 7: Reopening Workflow & Limits
    // ----------------------------------------------------
    console.log('\n--- Scenario 7: Reopening Resolved Request & Active Limit Enforcement ---');

    // Resolve Request 3 first (it is currently IN_PROGRESS by Ali)
    await request('/api/requests/3/resolve', {
      method: 'POST',
      token: techToken,
      body: { resolutionNote: 'Hallway lighting replaced with new energy-efficient LED tubes.' },
    });

    // Reopen Request 3 as Ahmad (owner)
    const reopenRes = await request('/api/requests/3/reopen', {
      method: 'POST',
      token: requesterToken,
      body: { reason: 'Lights are still flickering intermittently after 2 hours.' },
    });
    assert(reopenRes.status === 200, 'Reopening RESOLVED request succeeds with 200 OK');
    assert(reopenRes.body.data.status === RequestStatus.OPEN, 'Status returned to OPEN');
    assert(reopenRes.body.data.assignedTechnicianId === null, 'Assigned technician cleared upon reopening');
    assert(reopenRes.body.data.resolutionNote === null, 'Resolution note cleared upon reopening');

    // Check history includes reopening event
    const reopenedReqDetails = await request('/api/requests/3', { token: requesterToken });
    const history = reopenedReqDetails.body.data.history;
    const lastEvent = history[history.length - 1];
    assert(
      lastEvent.oldStatus === RequestStatus.RESOLVED && lastEvent.newStatus === RequestStatus.OPEN,
      'Reopen recorded in status history with oldStatus RESOLVED and newStatus OPEN',
    );

    // ----------------------------------------------------
    // Scenario 8: Feedback Rules & Ratings Attribution
    // ----------------------------------------------------
    console.log('\n--- Scenario 8: Feedback Constraints & Final Technician Attribution ---');

    // 8.1 Reject feedback on non-closed request
    const prematureFeedback = await request('/api/requests/1/feedback', {
      method: 'POST',
      token: requesterToken,
      body: { rating: 4, comment: 'Trying early feedback' },
    });
    assert(prematureFeedback.status === 409, 'Feedback on non-closed request rejected with 409 Conflict');

    // 8.2 Reject duplicate feedback (testReqId from Scenario 3 is already CLOSED with feedback)
    const duplicateFeedback = await request(`/api/requests/${testReqId}/feedback`, {
      method: 'POST',
      token: requesterToken,
      body: { rating: 3, comment: 'Duplicate attempt' },
    });
    assert(duplicateFeedback.status === 409, 'Duplicate feedback submission rejected with 409 Conflict');

    // ----------------------------------------------------
    // Scenario 9: Search, Scoped Discovery & Dashboard
    // ----------------------------------------------------
    console.log('\n--- Scenario 9: Filtered Discovery, Role Scoping & Dashboards ---');

    // 9.1 Filtered list
    const filterRes = await request('/api/requests?status=OPEN&page=1&limit=5', {
      token: dispatcherToken,
    });
    assert(filterRes.status === 200, 'Dispatcher lists requests with query filters -> 200 OK');
    assert(Array.isArray(filterRes.body.data?.items), 'Returned data includes items array');
    assert(typeof filterRes.body.data?.total === 'number', 'Returned data includes total count');

    // 9.2 Role Scoping: Requester only gets their own requests
    const requesterList = await request('/api/requests', { token: requesterToken });
    const allRequesterOwned = requesterList.body.data.items.every(
      (r: any) => r.requesterId === 1,
    );
    assert(allRequesterOwned, 'Requester list strictly scoped to own records');

    // 9.3 Dashboard Endpoints for each role
    const reqDash = await request('/api/dashboard', { token: requesterToken });
    assert(reqDash.status === 200 && reqDash.body.data.role === 'REQUESTER', 'Requester dashboard returned');

    const techDash = await request('/api/dashboard', { token: techToken });
    assert(techDash.status === 200 && techDash.body.data.role === 'TECHNICIAN', 'Technician dashboard returned');
    assert(typeof techDash.body.data.currentWorkload === 'number', 'Technician workload calculated');

    const dispDash = await request('/api/dashboard', { token: dispatcherToken });
    assert(dispDash.status === 200 && dispDash.body.data.role === 'DISPATCHER', 'Dispatcher dashboard returned');
    assert(Array.isArray(dispDash.body.data.technicianWorkloads), 'Technician workloads list returned');

    // ----------------------------------------------------
    // Scenario 10: Cross-Cutting Middleware & Response Wrapping
    // ----------------------------------------------------
    console.log('\n--- Scenario 10: X-Request-Id, Response Wrapping & Lifecycle ---');

    const sampleCall = await request('/api/categories', { token: requesterToken });
    assert(sampleCall.headers.has('x-request-id'), 'Response includes X-Request-Id header');
    assert(sampleCall.body.success === true, 'Response payload contains { success: true }');
    assert(sampleCall.body.requestId !== undefined, 'Response payload contains requestId');

    // ----------------------------------------------------
    // Scenario 11: Competing Requests / Concurrency
    // ----------------------------------------------------
    console.log('\n--- Scenario 11: Competing Requests Near Limit ---');

    // Create a new fresh requester to test competing requests
    const raceEmail = `race_${Date.now()}@university.edu`;
    const raceUserRes = await request('/api/auth/register', {
      method: 'POST',
      body: { fullName: 'Race Tester', email: raceEmail, password: 'Password1' },
    });
    const raceLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: raceEmail, password: 'Password1' },
    });
    const raceToken = raceLogin.body.data.access_token;

    // Concurrently send 8 creation requests (limit is 5)
    const promises = Array.from({ length: 8 }).map((_, idx) =>
      request('/api/requests', {
        method: 'POST',
        token: raceToken,
        body: {
          title: `Concurrent Request ${idx + 1}`,
          description: `Detailed concurrency description for request number ${idx + 1}.`,
          categoryId: 1,
          building: 'Science Hall',
          room: `Room ${idx + 1}`,
          priority: Priority.LOW,
        },
      }),
    );

    const raceResults = await Promise.all(promises);
    const successCount = raceResults.filter(r => r.status === 201).length;
    const rejectedCount = raceResults.filter(r => r.status === 409).length;

    assert(successCount === 5, `Exactly 5 concurrent requests succeeded (actual: ${successCount})`);
    assert(rejectedCount === 3, `Excess 3 concurrent requests rejected with 409 (actual: ${rejectedCount})`);

    // Verify stored active count in database
    const finalStoredCount = (await store.getRequests()).filter(
      r => r.requesterId === raceUserRes.body.data.id && r.status !== RequestStatus.CLOSED && r.status !== RequestStatus.CANCELLED
    ).length;
    assert(finalStoredCount === 5, `Store strictly preserved 5 active requests (actual: ${finalStoredCount})`);

  } catch (err) {
    console.error('Test execution error:', err);
    failedTests++;
  } finally {
    await app.close();
  }

  console.log('\n============================================================');
  console.log(`Test Execution Summary: ${passedTests} PASSED, ${failedTests} FAILED`);
  console.log('============================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  }
}

runAcceptanceTests();
