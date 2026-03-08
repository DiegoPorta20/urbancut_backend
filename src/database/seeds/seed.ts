import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import { User } from '../../modules/users/entities/user.entity';
import { Barbershop } from '../../modules/barbershops/entities/barbershop.entity';
import { Barber } from '../../modules/barbers/entities/barber.entity';
import { Service } from '../../modules/services/entities/service.entity';
import { Appointment } from '../../modules/appointments/entities/appointment.entity';
import { Payment } from '../../modules/payments/entities/payment.entity';
import { Review } from '../../modules/reviews/entities/review.entity';
import { Promotion } from '../../modules/promotions/entities/promotion.entity';
import { Membership } from '../../modules/memberships/entities/membership.entity';
import { Favorite } from '../../modules/favorites/entities/favorite.entity';
import { Notification } from '../../modules/notifications/entities/notification.entity';
import { UserRole } from '../../modules/users/enums/user-role.enum';
import { BarbershopStatus, MembershipPlan } from '../../modules/barbershops/enums/barbershop.enum';
import { AppointmentStatus } from '../../modules/appointments/enums/appointment-status.enum';

dotenv.config();

const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST ?? 'localhost',
  port: parseInt(process.env.DB_PORT ?? '3306', 10),
  username: process.env.DB_USERNAME ?? 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME ?? 'urbancut_db',
  entities: [User, Barbershop, Barber, Service, Appointment, Payment, Review, Promotion, Membership, Favorite, Notification],
  synchronize: false,
  logging: false,
});

async function seed() {
  await AppDataSource.initialize();
  console.log('🌱 Conectado a la base de datos. Iniciando seed...\n');

  // ─── LIMPIAR TABLAS (orden por FK) ────────────────────────────────────────
  await AppDataSource.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const entity of [
    'notifications', 'favorites', 'memberships', 'promotions',
    'reviews', 'payments', 'appointments', 'services', 'barbers',
    'barbershops', 'users',
  ]) {
    await AppDataSource.query(`TRUNCATE TABLE \`${entity}\``);
  }
  await AppDataSource.query('SET FOREIGN_KEY_CHECKS = 1');
  console.log('🗑️  Tablas limpiadas.\n');

  // ─── USUARIOS ─────────────────────────────────────────────────────────────
  const userRepo = AppDataSource.getRepository(User);

  const admin = userRepo.create({
    firstName: 'Admin',
    lastName: 'UrbanCut',
    email: 'admin@urbancut.pe',
    password: '123456',
    role: UserRole.ADMIN,
    phone: '+51900000000',
    isEmailVerified: true,
    isActive: true,
  });

  const owner1 = userRepo.create({
    firstName: 'Carlos',
    lastName: 'García',
    email: 'carlos.garcia@urbancut.pe',
    password: '123456',
    role: UserRole.BARBERSHOP_OWNER,
    phone: '+51987654321',
    isEmailVerified: true,
    isActive: true,
  });

  const owner2 = userRepo.create({
    firstName: 'Luis',
    lastName: 'Torres',
    email: 'luis.torres@urbancut.pe',
    password: '123456',
    role: UserRole.BARBERSHOP_OWNER,
    phone: '+51976543210',
    isEmailVerified: true,
    isActive: true,
  });

  const owner3 = userRepo.create({
    firstName: 'Milagros',
    lastName: 'Quispe',
    email: 'milagros.quispe@urbancut.pe',
    password: '123456',
    role: UserRole.BARBERSHOP_OWNER,
    phone: '+51965432109',
    isEmailVerified: true,
    isActive: true,
  });

  const customer1 = userRepo.create({
    firstName: 'Diego',
    lastName: 'Pérez',
    email: 'diego.perez@gmail.com',
    password: '123456',
    role: UserRole.CUSTOMER,
    phone: '+51954321098',
    isEmailVerified: true,
    isActive: true,
    lastLatitude: -12.1191,
    lastLongitude: -77.0282,
  });

  const customer2 = userRepo.create({
    firstName: 'Rodrigo',
    lastName: 'Martínez',
    email: 'rodrigo.martinez@gmail.com',
    password: '123456',
    role: UserRole.CUSTOMER,
    phone: '+51943210987',
    isEmailVerified: true,
    isActive: true,
    lastLatitude: -12.0920,
    lastLongitude: -77.0227,
  });

  const customer3 = userRepo.create({
    firstName: 'Andrés',
    lastName: 'Huanca',
    email: 'andres.huanca@gmail.com',
    password: '123456',
    role: UserRole.CUSTOMER,
    phone: '+51932109876',
    isEmailVerified: true,
    isActive: true,
    lastLatitude: -12.0464,
    lastLongitude: -77.0428,
  });

  const customer4 = userRepo.create({
    firstName: 'Sebastián',
    lastName: 'Vargas',
    email: 'sebastian.vargas@gmail.com',
    password: '123456',
    role: UserRole.CUSTOMER,
    phone: '+51921098765',
    isEmailVerified: false,
    isActive: true,
  });

  const savedUsers = await userRepo.save([
    admin, owner1, owner2, owner3,
    customer1, customer2, customer3, customer4,
  ]);
  const [savedAdmin, savedOwner1, savedOwner2, savedOwner3,
    savedCustomer1, savedCustomer2, savedCustomer3, savedCustomer4] = savedUsers;
  console.log(`✅ ${savedUsers.length} usuarios creados.`);

  // ─── BARBERÍAS ────────────────────────────────────────────────────────────
  const shopRepo = AppDataSource.getRepository(Barbershop);

  const businessHoursStandard = {
    monday:    { open: '09:00', close: '20:00', isOpen: true },
    tuesday:   { open: '09:00', close: '20:00', isOpen: true },
    wednesday: { open: '09:00', close: '20:00', isOpen: true },
    thursday:  { open: '09:00', close: '20:00', isOpen: true },
    friday:    { open: '09:00', close: '21:00', isOpen: true },
    saturday:  { open: '09:00', close: '18:00', isOpen: true },
    sunday:    { open: '10:00', close: '14:00', isOpen: false },
  };

  const shop1 = shopRepo.create({
    name: 'UrbanCut Miraflores',
    description: 'La barbería premium de Miraflores. Cortes modernos, ambiente exclusivo y atención personalizada.',
    address: 'Av. Larco 1150, Miraflores',
    city: 'Lima',
    district: 'Miraflores',
    latitude: -12.1197,
    longitude: -77.0282,
    phone: '+51987654321',
    email: 'miraflores@urbancut.pe',
    website: 'https://urbancut.pe',
    membershipPlan: MembershipPlan.PREMIUM,
    status: BarbershopStatus.ACTIVE,
    averageRating: 4.80,
    totalReviews: 48,
    isFeatured: true,
    instagramHandle: '@urbancut.miraflores',
    businessHours: businessHoursStandard,
    membershipExpiresAt: new Date('2026-12-31'),
    ownerId: savedOwner1.id,
    owner: savedOwner1,
  });

  const shop2 = shopRepo.create({
    name: 'Fade Kings San Isidro',
    description: 'Especialistas en fades, degradados y diseños. El estilo que buscas lo tenemos.',
    address: 'Av. Pardo y Aliaga 640, San Isidro',
    city: 'Lima',
    district: 'San Isidro',
    latitude: -12.0920,
    longitude: -77.0227,
    phone: '+51976543210',
    email: 'info@fadekings.pe',
    membershipPlan: MembershipPlan.PRO,
    status: BarbershopStatus.ACTIVE,
    averageRating: 4.60,
    totalReviews: 32,
    isFeatured: true,
    instagramHandle: '@fadekings.lima',
    businessHours: {
      ...businessHoursStandard,
      sunday: { open: '10:00', close: '16:00', isOpen: true },
    },
    membershipExpiresAt: new Date('2026-09-30'),
    ownerId: savedOwner2.id,
    owner: savedOwner2,
  });

  const shop3 = shopRepo.create({
    name: 'Classic Barber Barranco',
    description: 'Cortes clásicos y barba al estilo tradicional. Experiencia artesanal en el corazón de Barranco.',
    address: 'Jr. Unión 350, Barranco',
    city: 'Lima',
    district: 'Barranco',
    latitude: -12.1453,
    longitude: -77.0218,
    phone: '+51965432109',
    email: 'classicbarber@barranco.pe',
    membershipPlan: MembershipPlan.BASIC,
    status: BarbershopStatus.ACTIVE,
    averageRating: 4.30,
    totalReviews: 15,
    isFeatured: false,
    instagramHandle: '@classicbarber.barranco',
    businessHours: {
      ...businessHoursStandard,
      monday: { open: '09:00', close: '20:00', isOpen: false },
    },
    membershipExpiresAt: new Date('2026-06-30'),
    ownerId: savedOwner3.id,
    owner: savedOwner3,
  });

  const shop4 = shopRepo.create({
    name: 'The Gentleman Surco',
    description: 'Barbería de lujo para el hombre moderno. Afeitado con navaja, masajes faciales y más.',
    address: 'Av. Primavera 1145, Surco',
    city: 'Lima',
    district: 'Surco',
    latitude: -12.1048,
    longitude: -76.9798,
    phone: '+51954321098',
    email: 'info@thegentleman.pe',
    membershipPlan: MembershipPlan.PRO,
    status: BarbershopStatus.ACTIVE,
    averageRating: 4.70,
    totalReviews: 27,
    isFeatured: false,
    instagramHandle: '@thegentleman.surco',
    businessHours: businessHoursStandard,
    membershipExpiresAt: new Date('2026-08-31'),
    ownerId: savedOwner1.id,
    owner: savedOwner1,
  });

  const savedShops = await shopRepo.save([shop1, shop2, shop3, shop4]);
  const [savedShop1, savedShop2, savedShop3, savedShop4] = savedShops;
  console.log(`✅ ${savedShops.length} barberías creadas.`);

  // ─── BARBEROS ─────────────────────────────────────────────────────────────
  const barberRepo = AppDataSource.getRepository(Barber);

  const workingDaysWeekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
  const workingDaysAllWeek = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

  const barbers = barberRepo.create([
    // Shop 1 — UrbanCut Miraflores
    {
      firstName: 'Miguel',
      lastName: 'Ríos',
      bio: 'Barbero con 8 años de experiencia. Especialista en fades y cortes modernos.',
      yearsExperience: 8,
      averageRating: 4.90,
      totalReviews: 24,
      isActive: true,
      workingDays: workingDaysAllWeek,
      workingHours: { start: '09:00', end: '20:00' },
      barbershopId: savedShop1.id,
      barbershop: savedShop1,
    },
    {
      firstName: 'Kevin',
      lastName: 'Sánchez',
      bio: 'Experto en degradados y diseños creativos. Formado en academia de Lima y Buenos Aires.',
      yearsExperience: 5,
      averageRating: 4.70,
      totalReviews: 18,
      isActive: true,
      workingDays: ['tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
      workingHours: { start: '10:00', end: '20:00' },
      barbershopId: savedShop1.id,
      barbershop: savedShop1,
    },
    // Shop 2 — Fade Kings San Isidro
    {
      firstName: 'Jhon',
      lastName: 'Castillo',
      bio: 'Campeón regional de corte 2024. Especialista en skin fades y barbas esculpidas.',
      yearsExperience: 7,
      averageRating: 4.80,
      totalReviews: 20,
      isActive: true,
      workingDays: workingDaysAllWeek,
      workingHours: { start: '09:00', end: '21:00' },
      barbershopId: savedShop2.id,
      barbershop: savedShop2,
    },
    {
      firstName: 'Erick',
      lastName: 'Flores',
      bio: 'Barbero apasionado por el estilo clásico con toque moderno.',
      yearsExperience: 4,
      averageRating: 4.50,
      totalReviews: 12,
      isActive: true,
      workingDays: workingDaysWeekdays,
      workingHours: { start: '10:00', end: '19:00' },
      barbershopId: savedShop2.id,
      barbershop: savedShop2,
    },
    // Shop 3 — Classic Barber Barranco
    {
      firstName: 'Don',
      lastName: 'Alberto Paz',
      bio: 'Más de 20 años en el oficio. El maestro del corte clásico y afeitado con navaja.',
      yearsExperience: 20,
      averageRating: 4.60,
      totalReviews: 15,
      isActive: true,
      workingDays: ['tuesday', 'wednesday', 'thursday', 'friday', 'saturday'],
      workingHours: { start: '09:00', end: '18:00' },
      barbershopId: savedShop3.id,
      barbershop: savedShop3,
    },
    // Shop 4 — The Gentleman Surco
    {
      firstName: 'Rodrigo',
      lastName: 'Alva',
      bio: 'Especialista en tratamientos capilares y barbas. Experto en técnica francesa.',
      yearsExperience: 6,
      averageRating: 4.70,
      totalReviews: 14,
      isActive: true,
      workingDays: workingDaysAllWeek,
      workingHours: { start: '09:00', end: '20:00' },
      barbershopId: savedShop4.id,
      barbershop: savedShop4,
    },
    {
      firstName: 'Piero',
      lastName: 'Mendoza',
      bio: 'Barbero joven con estilo propio. Especialista en cortes urbanos y texturizados.',
      yearsExperience: 3,
      averageRating: 4.50,
      totalReviews: 8,
      isActive: true,
      workingDays: ['wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
      workingHours: { start: '10:00', end: '20:00' },
      barbershopId: savedShop4.id,
      barbershop: savedShop4,
    },
  ]);

  const savedBarbers = await barberRepo.save(barbers);
  const [barber1, barber2, barber3, barber4, barber5, barber6, barber7] = savedBarbers;
  console.log(`✅ ${savedBarbers.length} barberos creados.`);

  // ─── SERVICIOS ────────────────────────────────────────────────────────────
  const serviceRepo = AppDataSource.getRepository(Service);

  const services = serviceRepo.create([
    // Shop 1
    { name: 'Corte Clásico', description: 'Corte con tijera y máquina, acabado perfecto.', price: 35.00, durationMinutes: 30, category: 'Cortes', isActive: true, barbershopId: savedShop1.id, barbershop: savedShop1 },
    { name: 'Fade Premium', description: 'Degradado suave desde 0 hasta la parte superior, perfectamente gradado.', price: 45.00, durationMinutes: 45, category: 'Cortes', isActive: true, barbershopId: savedShop1.id, barbershop: savedShop1 },
    { name: 'Corte + Barba', description: 'Servicio completo: corte a elección más perfilado y delineado de barba.', price: 65.00, durationMinutes: 60, category: 'Combo', isActive: true, barbershopId: savedShop1.id, barbershop: savedShop1 },
    { name: 'Diseño Creativo', description: 'Diseños y figuras personalizadas. Consulta disponibilidad.', price: 55.00, durationMinutes: 50, category: 'Diseños', isActive: true, barbershopId: savedShop1.id, barbershop: savedShop1 },
    { name: 'Barba Premium', description: 'Perfilado, delineado y arreglo completo de barba con navaja.', price: 30.00, durationMinutes: 30, category: 'Barba', isActive: true, barbershopId: savedShop1.id, barbershop: savedShop1 },
    // Shop 2
    { name: 'Skin Fade', description: 'El degradado más fino posible, al ras de la piel.', price: 50.00, durationMinutes: 45, category: 'Fades', isActive: true, barbershopId: savedShop2.id, barbershop: savedShop2 },
    { name: 'Mid Fade', description: 'Degradado desde la mitad de la cabeza, moderno y limpio.', price: 45.00, durationMinutes: 40, category: 'Fades', isActive: true, barbershopId: savedShop2.id, barbershop: savedShop2 },
    { name: 'High Fade', description: 'Degradado alto, perfecto para looks urbanos y modernos.', price: 45.00, durationMinutes: 40, category: 'Fades', isActive: true, barbershopId: savedShop2.id, barbershop: savedShop2 },
    { name: 'Combo Fade + Barba', description: 'Fade a elección más arreglo completo de barba.', price: 70.00, durationMinutes: 70, category: 'Combos', isActive: true, barbershopId: savedShop2.id, barbershop: savedShop2 },
    // Shop 3
    { name: 'Corte Navaja', description: 'Corte artesanal realizado completamente con navaja. Experiencia única.', price: 40.00, durationMinutes: 45, category: 'Clásicos', isActive: true, barbershopId: savedShop3.id, barbershop: savedShop3 },
    { name: 'Afeitado Tradicional', description: 'Afeitado al ras con navaja de filo, toalla caliente y bálsamo aftershave.', price: 35.00, durationMinutes: 40, category: 'Afeitado', isActive: true, barbershopId: savedShop3.id, barbershop: savedShop3 },
    { name: 'Corte + Afeitado Completo', description: 'El servicio clásico completo: corte artesanal más afeitado tradicional.', price: 70.00, durationMinutes: 80, category: 'Clásicos', isActive: true, barbershopId: savedShop3.id, barbershop: savedShop3 },
    // Shop 4
    { name: 'Corte Ejecutivo', description: 'Corte elegante y pulido para el hombre de negocios.', price: 50.00, durationMinutes: 40, category: 'Premium', isActive: true, barbershopId: savedShop4.id, barbershop: savedShop4 },
    { name: 'Tratamiento Capilar', description: 'Hidratación profunda, masaje de cuero cabelludo y peinado final.', price: 80.00, durationMinutes: 60, category: 'Tratamientos', isActive: true, barbershopId: savedShop4.id, barbershop: savedShop4 },
    { name: 'The Full Gentleman', description: 'Corte + barba + tratamiento capilar + masaje facial. La experiencia completa.', price: 150.00, durationMinutes: 90, category: 'Experiencia', isActive: true, barbershopId: savedShop4.id, barbershop: savedShop4 },
  ]);

  const savedServices = await serviceRepo.save(services);
  console.log(`✅ ${savedServices.length} servicios creados.`);

  // Asignar servicios por barbería para referencias
  const svc = {
    shop1: savedServices.slice(0, 5),
    shop2: savedServices.slice(5, 9),
    shop3: savedServices.slice(9, 12),
    shop4: savedServices.slice(12, 15),
  };

  // ─── CITAS ────────────────────────────────────────────────────────────────
  const apptRepo = AppDataSource.getRepository(Appointment);

  const makeTime = (h: number, m: number) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;

  const appointments = apptRepo.create([
    // Completadas — para poder hacer reviews y pagos
    {
      customerId: savedCustomer1.id, customer: savedCustomer1,
      barbershopId: savedShop1.id, barbershop: savedShop1,
      barberId: barber1.id, barber: barber1,
      serviceId: svc.shop1[2].id, service: svc.shop1[2],
      appointmentDate: '2026-02-10' as any,
      startTime: makeTime(10, 0) as any,
      endTime: makeTime(11, 0) as any,
      price: 65.00,
      commissionAmount: 6.50,
      status: AppointmentStatus.COMPLETED,
      paymentMethod: 'stripe',
      completedAt: new Date('2026-02-10T11:00:00'),
    },
    {
      customerId: savedCustomer1.id, customer: savedCustomer1,
      barbershopId: savedShop2.id, barbershop: savedShop2,
      barberId: barber3.id, barber: barber3,
      serviceId: svc.shop2[0].id, service: svc.shop2[0],
      appointmentDate: '2026-02-20' as any,
      startTime: makeTime(14, 0) as any,
      endTime: makeTime(14, 45) as any,
      price: 50.00,
      commissionAmount: 5.00,
      status: AppointmentStatus.COMPLETED,
      paymentMethod: 'mercadopago',
      completedAt: new Date('2026-02-20T14:45:00'),
    },
    {
      customerId: savedCustomer2.id, customer: savedCustomer2,
      barbershopId: savedShop1.id, barbershop: savedShop1,
      barberId: barber2.id, barber: barber2,
      serviceId: svc.shop1[1].id, service: svc.shop1[1],
      appointmentDate: '2026-02-25' as any,
      startTime: makeTime(11, 0) as any,
      endTime: makeTime(11, 45) as any,
      price: 45.00,
      commissionAmount: 4.50,
      status: AppointmentStatus.COMPLETED,
      paymentMethod: 'stripe',
      completedAt: new Date('2026-02-25T11:45:00'),
    },
    {
      customerId: savedCustomer3.id, customer: savedCustomer3,
      barbershopId: savedShop3.id, barbershop: savedShop3,
      barberId: barber5.id, barber: barber5,
      serviceId: svc.shop3[2].id, service: svc.shop3[2],
      appointmentDate: '2026-03-01' as any,
      startTime: makeTime(9, 0) as any,
      endTime: makeTime(10, 20) as any,
      price: 70.00,
      commissionAmount: 7.00,
      status: AppointmentStatus.COMPLETED,
      paymentMethod: 'yape',
      completedAt: new Date('2026-03-01T10:20:00'),
    },
    {
      customerId: savedCustomer2.id, customer: savedCustomer2,
      barbershopId: savedShop4.id, barbershop: savedShop4,
      barberId: barber6.id, barber: barber6,
      serviceId: svc.shop4[2].id, service: svc.shop4[2],
      appointmentDate: '2026-03-05' as any,
      startTime: makeTime(15, 0) as any,
      endTime: makeTime(16, 30) as any,
      price: 150.00,
      commissionAmount: 15.00,
      status: AppointmentStatus.COMPLETED,
      paymentMethod: 'stripe',
      completedAt: new Date('2026-03-05T16:30:00'),
    },
    // Confirmadas — próximas
    {
      customerId: savedCustomer1.id, customer: savedCustomer1,
      barbershopId: savedShop1.id, barbershop: savedShop1,
      barberId: barber1.id, barber: barber1,
      serviceId: svc.shop1[0].id, service: svc.shop1[0],
      appointmentDate: '2026-03-12' as any,
      startTime: makeTime(10, 0) as any,
      endTime: makeTime(10, 30) as any,
      price: 35.00,
      commissionAmount: 3.50,
      status: AppointmentStatus.CONFIRMED,
      paymentMethod: 'stripe',
      confirmedAt: new Date('2026-03-08T09:00:00'),
    },
    {
      customerId: savedCustomer3.id, customer: savedCustomer3,
      barbershopId: savedShop2.id, barbershop: savedShop2,
      barberId: barber3.id, barber: barber3,
      serviceId: svc.shop2[3].id, service: svc.shop2[3],
      appointmentDate: '2026-03-13' as any,
      startTime: makeTime(16, 0) as any,
      endTime: makeTime(17, 10) as any,
      price: 70.00,
      commissionAmount: 7.00,
      status: AppointmentStatus.CONFIRMED,
      paymentMethod: 'mercadopago',
      confirmedAt: new Date('2026-03-08T10:00:00'),
    },
    {
      customerId: savedCustomer4.id, customer: savedCustomer4,
      barbershopId: savedShop4.id, barbershop: savedShop4,
      barberId: barber6.id, barber: barber6,
      serviceId: svc.shop4[0].id, service: svc.shop4[0],
      appointmentDate: '2026-03-15' as any,
      startTime: makeTime(11, 0) as any,
      endTime: makeTime(11, 40) as any,
      price: 50.00,
      commissionAmount: 5.00,
      status: AppointmentStatus.CONFIRMED,
      paymentMethod: 'stripe',
      confirmedAt: new Date('2026-03-08T08:00:00'),
    },
    // Cancelada
    {
      customerId: savedCustomer2.id, customer: savedCustomer2,
      barbershopId: savedShop1.id, barbershop: savedShop1,
      barberId: barber2.id, barber: barber2,
      serviceId: svc.shop1[4].id, service: svc.shop1[4],
      appointmentDate: '2026-03-07' as any,
      startTime: makeTime(13, 0) as any,
      endTime: makeTime(13, 30) as any,
      price: 30.00,
      commissionAmount: 0,
      status: AppointmentStatus.CANCELLED_BY_CUSTOMER,
      cancellationReason: 'Surgió un imprevisto en el trabajo',
      cancelledAt: new Date('2026-03-06T20:00:00'),
    },
    // Pendiente de pago
    {
      customerId: savedCustomer4.id, customer: savedCustomer4,
      barbershopId: savedShop3.id, barbershop: savedShop3,
      barberId: barber5.id, barber: barber5,
      serviceId: svc.shop3[0].id, service: svc.shop3[0],
      appointmentDate: '2026-03-18' as any,
      startTime: makeTime(9, 0) as any,
      endTime: makeTime(9, 45) as any,
      price: 40.00,
      commissionAmount: 4.00,
      status: AppointmentStatus.PENDING_PAYMENT,
    },
  ]);

  const savedAppointments = await apptRepo.save(appointments);
  console.log(`✅ ${savedAppointments.length} citas creadas.`);

  // ─── PAGOS ────────────────────────────────────────────────────────────────
  const paymentRepo = AppDataSource.getRepository(Payment);

  // Pagos para las citas completadas (índices 0..4) y confirmadas con pago (5..7)
  const completedAndConfirmed = [0, 1, 2, 3, 4, 5, 6, 7];
  const paymentData = [
    { provider: 'stripe',      providerPaymentId: 'pi_3OsGhT2eZvKYlo2C0001', amount: 65.00,  currency: 'PEN', status: 'completed' },
    { provider: 'mercadopago', providerPaymentId: 'MP-PAY-00002',           amount: 50.00,  currency: 'PEN', status: 'completed' },
    { provider: 'stripe',      providerPaymentId: 'pi_3OsGhT2eZvKYlo2C0003', amount: 45.00,  currency: 'PEN', status: 'completed' },
    { provider: 'yape',        providerPaymentId: 'YAPE-TXN-00004',         amount: 70.00,  currency: 'PEN', status: 'completed' },
    { provider: 'stripe',      providerPaymentId: 'pi_3OsGhT2eZvKYlo2C0005', amount: 150.00, currency: 'PEN', status: 'completed' },
    { provider: 'stripe',      providerPaymentId: 'pi_3OsGhT2eZvKYlo2C0006', amount: 35.00,  currency: 'PEN', status: 'completed' },
    { provider: 'mercadopago', providerPaymentId: 'MP-PAY-00007',           amount: 70.00,  currency: 'PEN', status: 'completed' },
    { provider: 'stripe',      providerPaymentId: 'pi_3OsGhT2eZvKYlo2C0008', amount: 50.00,  currency: 'PEN', status: 'completed' },
  ];

  const paymentsToSave = paymentData.map((p, i) => {
    const appt = savedAppointments[completedAndConfirmed[i]];
    return paymentRepo.create({
      appointmentId: appt.id,
      appointment: appt,
      userId: appt.customerId,
      amount: p.amount,
      currency: p.currency,
      provider: p.provider,
      providerPaymentId: p.providerPaymentId,
      status: p.status as any,
      metadata: { source: 'seed' },
    });
  });

  await paymentRepo.save(paymentsToSave);
  console.log(`✅ ${paymentsToSave.length} pagos creados.`);

  // ─── REVIEWS ──────────────────────────────────────────────────────────────
  const reviewRepo = AppDataSource.getRepository(Review);

  const reviews = reviewRepo.create([
    {
      customerId: savedCustomer1.id, customer: savedCustomer1,
      barbershopId: savedShop1.id, barbershop: savedShop1,
      barberId: barber1.id, barber: barber1,
      appointmentId: savedAppointments[0].id, appointment: savedAppointments[0],
      rating: 5,
      comment: '¡Excelente servicio! Miguel es un crack, el fade quedó perfecto. Definitivamente vuelvo.',
      images: [],
      isPublic: true,
    },
    {
      customerId: savedCustomer1.id, customer: savedCustomer1,
      barbershopId: savedShop2.id, barbershop: savedShop2,
      barberId: barber3.id, barber: barber3,
      appointmentId: savedAppointments[1].id, appointment: savedAppointments[1],
      rating: 5,
      comment: 'Jhon es un artista con las tijeras. El skin fade que me hizo es de otro nivel. El local es muy cómodo también.',
      images: [],
      isPublic: true,
    },
    {
      customerId: savedCustomer2.id, customer: savedCustomer2,
      barbershopId: savedShop1.id, barbershop: savedShop1,
      barberId: barber2.id, barber: barber2,
      appointmentId: savedAppointments[2].id, appointment: savedAppointments[2],
      rating: 4,
      comment: 'Muy buena atención, el corte quedó como lo pedí. A veces hay un poco de espera pero vale la pena.',
      images: [],
      isPublic: true,
    },
    {
      customerId: savedCustomer3.id, customer: savedCustomer3,
      barbershopId: savedShop3.id, barbershop: savedShop3,
      barberId: barber5.id, barber: barber5,
      appointmentId: savedAppointments[3].id, appointment: savedAppointments[3],
      rating: 4,
      comment: 'Don Alberto es una leyenda. El afeitado con navaja es una experiencia única. Ambiente tranquilo y auténtico.',
      images: [],
      isPublic: true,
    },
    {
      customerId: savedCustomer2.id, customer: savedCustomer2,
      barbershopId: savedShop4.id, barbershop: savedShop4,
      barberId: barber6.id, barber: barber6,
      appointmentId: savedAppointments[4].id, appointment: savedAppointments[4],
      rating: 5,
      comment: 'El Full Gentleman es una experiencia increíble. El masaje, el tratamiento y el corte... todo impecable. Lo recomiendo 100%.',
      images: [],
      isPublic: true,
    },
  ]);

  await reviewRepo.save(reviews);
  console.log(`✅ ${reviews.length} reseñas creadas.`);

  // ─── PROMOCIONES ──────────────────────────────────────────────────────────
  const promoRepo = AppDataSource.getRepository(Promotion);

  const promotions = promoRepo.create([
    {
      title: '20% OFF en Fade Premium — Marzo',
      description: 'Durante todo marzo, lleva tu Fade Premium con el 20% de descuento. Solo con reserva anticipada.',
      discountType: 'percentage' as any,
      discountValue: 20,
      promoCode: 'MARZO20',
      startDate: new Date('2026-03-01'),
      endDate: new Date('2026-03-31'),
      isActive: true,
      usageCount: 12,
      maxUsage: 50,
      barbershopId: savedShop1.id,
      barbershop: savedShop1,
    },
    {
      title: 'Combo Especial Viernes — Corte + Barba',
      description: 'Solo los viernes: Fade + Barba completo por S/55 en lugar de S/70.',
      discountType: 'fixed' as any,
      discountValue: 15,
      promoCode: 'VIERNESFADE',
      startDate: new Date('2026-03-07'),
      endDate: new Date('2026-04-30'),
      isActive: true,
      usageCount: 5,
      maxUsage: 100,
      barbershopId: savedShop2.id,
      barbershop: savedShop2,
    },
    {
      title: 'Primera Visita — 15% OFF',
      description: 'Si es tu primera vez en Classic Barber, disfruta un 15% de descuento en cualquier servicio.',
      discountType: 'percentage' as any,
      discountValue: 15,
      promoCode: 'BIENVENIDO15',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2026-12-31'),
      isActive: true,
      usageCount: 8,
      maxUsage: undefined,
      barbershopId: savedShop3.id,
      barbershop: savedShop3,
    },
  ]);

  await promoRepo.save(promotions);
  console.log(`✅ ${promotions.length} promociones creadas.`);

  // ─── MEMBRESÍAS ───────────────────────────────────────────────────────────
  const membershipRepo = AppDataSource.getRepository(Membership);

  const memberships = membershipRepo.create([
    {
      barbershopId: savedShop1.id, barbershop: savedShop1,
      plan: MembershipPlan.PREMIUM,
      price: 299.00,
      currency: 'PEN',
      status: 'active' as any,
      startDate: '2026-01-01' as any,
      endDate: '2026-12-31' as any,
      paymentReference: 'MP-MEMB-00001',
    },
    {
      barbershopId: savedShop2.id, barbershop: savedShop2,
      plan: MembershipPlan.PRO,
      price: 149.00,
      currency: 'PEN',
      status: 'active' as any,
      startDate: '2026-01-01' as any,
      endDate: '2026-09-30' as any,
      paymentReference: 'MP-MEMB-00002',
    },
    {
      barbershopId: savedShop3.id, barbershop: savedShop3,
      plan: MembershipPlan.BASIC,
      price: 49.00,
      currency: 'PEN',
      status: 'active' as any,
      startDate: '2026-01-01' as any,
      endDate: '2026-06-30' as any,
      paymentReference: 'MP-MEMB-00003',
    },
    {
      barbershopId: savedShop4.id, barbershop: savedShop4,
      plan: MembershipPlan.PRO,
      price: 149.00,
      currency: 'PEN',
      status: 'active' as any,
      startDate: '2026-01-01' as any,
      endDate: '2026-08-31' as any,
      paymentReference: 'MP-MEMB-00004',
    },
  ]);

  await membershipRepo.save(memberships);
  console.log(`✅ ${memberships.length} membresías creadas.`);

  // ─── FAVORITOS ────────────────────────────────────────────────────────────
  const favRepo = AppDataSource.getRepository(Favorite);

  const favorites = favRepo.create([
    { userId: savedCustomer1.id, user: savedCustomer1, barbershopId: savedShop1.id, barbershop: savedShop1 },
    { userId: savedCustomer1.id, user: savedCustomer1, barbershopId: savedShop2.id, barbershop: savedShop2 },
    { userId: savedCustomer2.id, user: savedCustomer2, barbershopId: savedShop1.id, barbershop: savedShop1 },
    { userId: savedCustomer2.id, user: savedCustomer2, barbershopId: savedShop4.id, barbershop: savedShop4 },
    { userId: savedCustomer3.id, user: savedCustomer3, barbershopId: savedShop3.id, barbershop: savedShop3 },
    { userId: savedCustomer4.id, user: savedCustomer4, barbershopId: savedShop4.id, barbershop: savedShop4 },
  ]);

  await favRepo.save(favorites);
  console.log(`✅ ${favorites.length} favoritos creados.`);

  // ─── NOTIFICACIONES ───────────────────────────────────────────────────────
  const notifRepo = AppDataSource.getRepository(Notification);

  const notifications = notifRepo.create([
    {
      userId: savedCustomer1.id, user: savedCustomer1,
      title: 'Cita Confirmada ✅',
      body: 'Tu cita en UrbanCut Miraflores para el 12 de marzo a las 10:00 ha sido confirmada.',
      type: 'appointment_confirmed' as any,
      isRead: false,
      data: { appointmentId: savedAppointments[5].id },
    },
    {
      userId: savedCustomer1.id, user: savedCustomer1,
      title: 'Recordatorio de Cita 🗓️',
      body: 'Mañana tienes cita a las 10:00 en UrbanCut Miraflores con Miguel Ríos.',
      type: 'appointment_reminder' as any,
      isRead: false,
      data: { appointmentId: savedAppointments[5].id },
    },
    {
      userId: savedCustomer1.id, user: savedCustomer1,
      title: 'Pago Exitoso 💳',
      body: 'Se procesó tu pago de S/65.00 por el servicio Corte + Barba en UrbanCut Miraflores.',
      type: 'payment_success' as any,
      isRead: true,
      data: { amount: 65.00 },
    },
    {
      userId: savedCustomer2.id, user: savedCustomer2,
      title: 'Cita Confirmada ✅',
      body: 'Tu cita en Fade Kings San Isidro para el 13 de marzo a las 16:00 ha sido confirmada.',
      type: 'appointment_confirmed' as any,
      isRead: false,
      data: { appointmentId: savedAppointments[6].id },
    },
    {
      userId: savedCustomer2.id, user: savedCustomer2,
      title: '¡Nueva Promoción! 🎉',
      body: 'Fade Kings tiene un combo especial los viernes. Corte + Barba por S/55. Reserva ya.',
      type: 'promotion' as any,
      isRead: false,
      data: { barbershopId: savedShop2.id },
    },
    {
      userId: savedCustomer3.id, user: savedCustomer3,
      title: 'Reseña Recibida ⭐',
      body: 'Gracias por tu reseña de 4 estrellas en Classic Barber Barranco.',
      type: 'review_received' as any,
      isRead: true,
      data: {},
    },
    {
      userId: savedCustomer4.id, user: savedCustomer4,
      title: 'Cita Confirmada ✅',
      body: 'Tu cita en The Gentleman Surco para el 15 de marzo a las 11:00 ha sido confirmada.',
      type: 'appointment_confirmed' as any,
      isRead: false,
      data: { appointmentId: savedAppointments[7].id },
    },
    {
      userId: savedOwner1.id, user: savedOwner1,
      title: 'Nueva Cita Reservada 📅',
      body: 'Diego Pérez reservó un Corte Clásico para el 12 de marzo a las 10:00.',
      type: 'appointment_confirmed' as any,
      isRead: false,
      data: { appointmentId: savedAppointments[5].id },
    },
    {
      userId: savedOwner2.id, user: savedOwner2,
      title: 'Nueva Cita Reservada 📅',
      body: 'Andrés Huanca reservó Combo Fade + Barba para el 13 de marzo a las 16:00.',
      type: 'appointment_confirmed' as any,
      isRead: false,
      data: { appointmentId: savedAppointments[6].id },
    },
  ]);

  await notifRepo.save(notifications);
  console.log(`✅ ${notifications.length} notificaciones creadas.\n`);

  // ─── RESUMEN ──────────────────────────────────────────────────────────────
  console.log('════════════════════════════════════════');
  console.log('  🎉 Seed completado exitosamente');
  console.log('════════════════════════════════════════\n');
  console.log('📧 Cuentas de acceso (contraseña: 123456)');
  console.log('────────────────────────────────────────');
  console.log('  ADMIN          admin@urbancut.pe');
  console.log('  OWNER 1        carlos.garcia@urbancut.pe');
  console.log('  OWNER 2        luis.torres@urbancut.pe');
  console.log('  OWNER 3        milagros.quispe@urbancut.pe');
  console.log('  CUSTOMER 1     diego.perez@gmail.com');
  console.log('  CUSTOMER 2     rodrigo.martinez@gmail.com');
  console.log('  CUSTOMER 3     andres.huanca@gmail.com');
  console.log('  CUSTOMER 4     sebastian.vargas@gmail.com');
  console.log('────────────────────────────────────────\n');

  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error('❌ Error durante el seed:', err);
  process.exit(1);
});
