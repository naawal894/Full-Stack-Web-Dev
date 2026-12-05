import { Injectable, Inject } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppDataSource } from '../src/database/data-source';
import { StorageModule } from '../src/storage/storage.module';
import { TypeOrmStorage } from '../src/storage/typeorm-storage';
import { FakeStorage } from '../src/storage/fake-storage';
import { FIXFLOW_STORE } from '../src/common/constants';
import { IFixFlowStore } from '../src/common/interfaces/storage.interface';

declare const describe: any;
declare const it: any;
declare const expect: any;
declare const beforeAll: any;
declare const afterAll: any;

@Injectable()
export class ConsumerService {
  constructor(
    @Inject(FIXFLOW_STORE)
    private readonly store: IFixFlowStore,
  ) {}

  getStore(): IFixFlowStore {
    return this.store;
  }

  getUsers() {
    return this.store.getUsers();
  }

  getCategories() {
    return this.store.getCategories();
  }

  findUser(id: number) {
    return this.store.findUserById(id);
  }
}

const typeOrmTestRoot = TypeOrmModule.forRoot({
  ...AppDataSource.options,
  synchronize: false,
  autoLoadEntities: true,
});

if (typeof describe !== 'undefined') {
  describe('Storage Token Swap Demonstration', () => {
    let testingModule: TestingModule;
    let consumerService: ConsumerService;
    let swappedStore: IFixFlowStore;

    beforeAll(async () => {
      testingModule = await Test.createTestingModule({
        imports: [typeOrmTestRoot, StorageModule],
        providers: [ConsumerService],
      })
        .overrideProvider(FIXFLOW_STORE)
        .useClass(FakeStorage)
        .compile();

      consumerService = testingModule.get<ConsumerService>(ConsumerService);
      swappedStore = testingModule.get<IFixFlowStore>(FIXFLOW_STORE);
    });

    afterAll(async () => {
      await testingModule.close();
    });

    it('should successfully override FIXFLOW_STORE provider with FakeStorage', () => {
      expect(swappedStore).toBeDefined();
      expect(swappedStore).toBeInstanceOf(FakeStorage);
      expect(swappedStore).not.toBeInstanceOf(TypeOrmStorage);
    });

    it('should inject FakeStorage into ConsumerService via FIXFLOW_STORE token', () => {
      expect(consumerService.getStore()).toBeDefined();
      expect(consumerService.getStore()).toBeInstanceOf(FakeStorage);
    });

    it('should verify services still work with the swapped implementation', async () => {
      const users = await consumerService.getUsers();
      expect(Array.isArray(users)).toBe(true);
      expect(users.length).toBeGreaterThan(0);
      expect(users[0].fullName).toBe('Fake Requester');
      expect(users[0].email).toBe('requester@fake.com');

      const categories = await consumerService.getCategories();
      expect(Array.isArray(categories)).toBe(true);
      expect(categories.length).toBeGreaterThan(0);
      expect(categories[0].name).toBe('Fake Plumbing');

      const user = await consumerService.findUser(101);
      expect(user).toBeDefined();
      expect(user?.fullName).toBe('Fake Requester');
    });

    it('should demonstrate default StorageModule resolves to TypeOrmStorage when not overridden', async () => {
      const defaultModule = await Test.createTestingModule({
        imports: [typeOrmTestRoot, StorageModule],
        providers: [ConsumerService],
      }).compile();

      const defaultStore = defaultModule.get<IFixFlowStore>(FIXFLOW_STORE);
      const defaultService =
        defaultModule.get<ConsumerService>(ConsumerService);

      expect(defaultStore).toBeInstanceOf(TypeOrmStorage);
      expect(defaultService.getStore()).toBeInstanceOf(TypeOrmStorage);

      await defaultModule.close();
    });
  });
}

export async function runDemonstrationScript(): Promise<void> {
  console.log('=== Storage Token Swap Demonstration Script ===\n');

  console.log(
    '1. Setting up Test.createTestingModule with TypeOrmModule + StorageModule...',
  );
  console.log('2. Overriding FIXFLOW_STORE token with FakeStorage class...');

  const testingModule = await Test.createTestingModule({
    imports: [typeOrmTestRoot, StorageModule],
    providers: [ConsumerService],
  })
    .overrideProvider(FIXFLOW_STORE)
    .useClass(FakeStorage)
    .compile();

  const consumerService = testingModule.get<ConsumerService>(ConsumerService);
  const swappedStore = testingModule.get<IFixFlowStore>(FIXFLOW_STORE);

  console.log('\n--- Verifying Injected Storage Instance ---');
  console.log(
    'Is store instance of FakeStorage?:',
    swappedStore instanceof FakeStorage,
  );
  console.log(
    'Is store instance of TypeOrmStorage?:',
    swappedStore instanceof TypeOrmStorage,
  );
  console.log(
    'Is service store instance of FakeStorage?:',
    consumerService.getStore() instanceof FakeStorage,
  );

  console.log(
    '\n--- Verifying ConsumerService with Swapped Implementation ---',
  );
  const users = await consumerService.getUsers();
  console.log(`Found ${users.length} users in FakeStorage:`);
  users.forEach((u: any) =>
    console.log(`  - [ID: ${u.id}] ${u.fullName} (${u.role}) - ${u.email}`),
  );

  const categories = await consumerService.getCategories();
  console.log(`Found ${categories.length} categories in FakeStorage:`);
  categories.forEach((c: any) =>
    console.log(`  - [ID: ${c.id}] ${c.name}: ${c.description}`),
  );

  console.log('\n--- Verifying Default Module Behavior (TypeOrmStorage) ---');
  const defaultModule = await Test.createTestingModule({
    imports: [typeOrmTestRoot, StorageModule],
    providers: [ConsumerService],
  }).compile();

  const defaultStore = defaultModule.get<IFixFlowStore>(FIXFLOW_STORE);
  console.log(
    'Is default store instance of TypeOrmStorage?:',
    defaultStore instanceof TypeOrmStorage,
  );

  await testingModule.close();
  await defaultModule.close();

  console.log(
    '\n=== Storage Token Swap Demonstration Complete: DI Token approach verified successfully! ===',
  );
}

if (typeof describe === 'undefined') {
  runDemonstrationScript().catch(console.error);
}
