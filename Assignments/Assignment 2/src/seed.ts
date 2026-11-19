import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { FIXFLOW_STORE } from './common/constants';
import { IFixFlowStore } from './common/interfaces/storage.interface';
import { populateSeedData } from './common/seed-data';
import { User, Category, ServiceRequest } from './common/interfaces/entities';

export async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const store = app.get<IFixFlowStore>(FIXFLOW_STORE);

  await populateSeedData(store, true);

  // ==========================================
  // Summary Logging
  // ==========================================
  const users: User[] = store.getUsers();
  const categories: Category[] = store.getCategories();
  const requests: ServiceRequest[] = store.getRequests();

  console.log('\n================ FixFlow Seed Summary ================');
  console.log(`Users seeded (${users.length}):`);
  users.forEach((u: User) => {
    const cats = u.supportedCategoryIds ? ` [Categories: ${u.supportedCategoryIds.join(', ')}]` : '';
    console.log(`  - [ID: ${u.id}] ${u.fullName} (${u.role}) - ${u.email}${cats}`);
  });

  console.log(`\nCategories seeded (${categories.length}):`);
  categories.forEach((c: Category) => {
    console.log(`  - [ID: ${c.id}] ${c.name}: "${c.description}"`);
  });

  console.log(`\nRequests seeded (${requests.length}):`);
  requests.forEach((r: ServiceRequest) => {
    const tech = r.assignedTechnicianId ? ` -> Tech ID: ${r.assignedTechnicianId}` : '';
    const historyCount = store.getStatusHistoryByRequestId(r.id).length;
    console.log(
      `  - [ID: ${r.id}] "${r.title}" (Status: ${r.status}, Priority: ${r.priority}, Requester ID: ${r.requesterId}${tech}, History entries: ${historyCount})`,
    );
  });
  console.log('======================================================\n');

  await app.close();
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
