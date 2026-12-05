import * as bcrypt from 'bcryptjs';
import { Role, Priority, RequestStatus } from './constants';
import { IFixFlowStore } from './interfaces/storage.interface';

export async function populateSeedData(
  store: IFixFlowStore,
  resetFirst: boolean = false,
): Promise<void> {
  const passwordHash = await bcrypt.hash('Password1', 10);

  await store.runInTransaction(async (tx) => {
    if (resetFirst) {
      await tx.reset();
    }

    // ==========================================
    // 1. Seed Categories first (for FK integrity)
    // ==========================================
    const electrical = await tx.createCategory({
      name: 'Electrical',
      description:
        'Electrical maintenance including wiring, power outlets, and lighting',
      active: true,
    });

    const plumbing = await tx.createCategory({
      name: 'Plumbing',
      description:
        'Plumbing services including pipes, faucets, and water systems',
      active: true,
    });

    const itSupport = await tx.createCategory({
      name: 'IT Support',
      description:
        'IT and network support including computers, projectors, and internet',
      active: true,
    });

    const furniture = await tx.createCategory({
      name: 'Furniture',
      description:
        'Furniture repair and replacement including desks, chairs, and fixtures',
      active: true,
    });

    // ==========================================
    // 2. Seed Users
    // ==========================================
    const nawal = await tx.createUser({
      fullName: 'Nawal Fateh',
      email: '242211@students.au.edu.pk',
      passwordHash,
      role: Role.REQUESTER,
    });

    const sara = await tx.createUser({
      fullName: 'Sara Ahmed',
      email: 'sara@university.edu',
      passwordHash,
      role: Role.REQUESTER,
    });

    const ali = await tx.createUser({
      fullName: 'Ali Hassan',
      email: 'ali@university.edu',
      passwordHash,
      role: Role.TECHNICIAN,
      supportedCategoryIds: [electrical.id, plumbing.id],
    });

    await tx.createUser({
      fullName: 'Usman Malik',
      email: 'usman@university.edu',
      passwordHash,
      role: Role.TECHNICIAN,
      supportedCategoryIds: [itSupport.id, furniture.id],
    });

    await tx.createUser({
      fullName: 'Bilal Siddiqui',
      email: 'bilal@university.edu',
      passwordHash,
      role: Role.TECHNICIAN,
      supportedCategoryIds: [electrical.id, itSupport.id],
    });

    const dispatcher = await tx.createUser({
      fullName: 'Admin Dispatcher',
      email: 'dispatcher@university.edu',
      passwordHash,
      role: Role.DISPATCHER,
    });

    // ==========================================
    // 3. Seed Requests & Status History
    // ==========================================
    // Request 1: OPEN
    const req1 = await tx.createRequest({
      title: 'Broken projector in Lab 3',
      description:
        'The projector in Computer Lab 3 is not displaying any image. It was working fine yesterday.',
      categoryId: itSupport.id,
      building: 'CS Building',
      room: 'Lab 3',
      priority: Priority.HIGH,
      status: RequestStatus.OPEN,
      requesterId: nawal.id,
      assignedTechnicianId: null,
      resolutionNote: null,
    });

    await tx.createStatusHistory({
      requestId: req1.id,
      oldStatus: null,
      newStatus: RequestStatus.OPEN,
      actorId: nawal.id,
      note: 'Request created',
      timestamp: new Date(Date.now() - 3600000 * 3),
    });

    // Request 2: ASSIGNED
    const req2 = await tx.createRequest({
      title: 'Leaking faucet in washroom',
      description:
        'There is a constant drip from the faucet in the second floor washroom.',
      categoryId: plumbing.id,
      building: 'Admin Block',
      room: 'Washroom 2F',
      priority: Priority.MEDIUM,
      status: RequestStatus.ASSIGNED,
      requesterId: sara.id,
      assignedTechnicianId: ali.id,
      resolutionNote: null,
    });

    await tx.createStatusHistory({
      requestId: req2.id,
      oldStatus: null,
      newStatus: RequestStatus.OPEN,
      actorId: sara.id,
      note: 'Request created',
      timestamp: new Date(Date.now() - 3600000 * 2),
    });

    await tx.createStatusHistory({
      requestId: req2.id,
      oldStatus: RequestStatus.OPEN,
      newStatus: RequestStatus.ASSIGNED,
      actorId: dispatcher.id,
      note: `Assigned to technician ${ali.id}`,
      timestamp: new Date(Date.now() - 3600000),
    });

    // Request 3: IN_PROGRESS
    const req3 = await tx.createRequest({
      title: 'Flickering lights in hallway',
      description:
        'The corridor lights on the third floor keep flickering throughout the day.',
      categoryId: electrical.id,
      building: 'Engineering Block',
      room: 'Corridor 3F',
      priority: Priority.LOW,
      status: RequestStatus.IN_PROGRESS,
      requesterId: nawal.id,
      assignedTechnicianId: ali.id,
      resolutionNote: null,
    });

    await tx.createStatusHistory({
      requestId: req3.id,
      oldStatus: null,
      newStatus: RequestStatus.OPEN,
      actorId: nawal.id,
      note: 'Request created',
      timestamp: new Date(Date.now() - 3600000 * 4),
    });

    await tx.createStatusHistory({
      requestId: req3.id,
      oldStatus: RequestStatus.OPEN,
      newStatus: RequestStatus.ASSIGNED,
      actorId: dispatcher.id,
      note: `Assigned to technician ${ali.id}`,
      timestamp: new Date(Date.now() - 3600000 * 2),
    });

    await tx.createStatusHistory({
      requestId: req3.id,
      oldStatus: RequestStatus.ASSIGNED,
      newStatus: RequestStatus.IN_PROGRESS,
      actorId: ali.id,
      note: 'Technician started work',
      timestamp: new Date(Date.now() - 3600000),
    });
  });
}
