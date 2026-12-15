import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Appointment,
  AppointmentStatus,
  BLUEPRINT_LIMITS,
  CarouselItem,
  ClientProfile,
  FinancialEntry,
  Giveaway,
  GiveawayEntry,
  PortfolioItem,
  PublicSlot,
  SelectedServiceSnapshot,
  ServiceCategory,
  ServiceItem,
  StaffUser,
  StudioConfig,
  formatBRL,
  formatDateBR,
  formatDuration,
} from '../types';
import { createSalt, createSafeId, hashPassword } from './crypto';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_CAROUSEL,
  DEFAULT_CATEGORIES,
  DEFAULT_GIVEAWAYS,
  DEFAULT_PORTFOLIO,
  DEFAULT_SERVICES,
  DEFAULT_STUDIO_CONFIG,
} from './seedDefaults';

const clampStr = (val: string | undefined, max: number): string =>
  (val || '').trim().slice(0, max);

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function computeAvailableSlots(
  dateStr: string,
  neededDurationMinutes: number,
  config: StudioConfig,
  occupiedSlots: PublicSlot[]
): { time: string; available: boolean }[] {
  if (!BLUEPRINT_LIMITS.DATE_REGEX.test(dateStr)) return [];

  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const dayOfWeek = dateObj.getDay();

  if (!config.workingDays.includes(dayOfWeek)) {
    return [];
  }

  const openMin = timeToMinutes(config.openHour || '08:30');
  const closeMin = timeToMinutes(config.closeHour || '19:00');
  const step = Math.max(15, config.slotIntervalMinutes || 30);
  const needed = Math.max(15, neededDurationMinutes || 30);

  const dayOccupied = occupiedSlots
    .filter((s) => s.date === dateStr)
    .map((s) => ({
      start: timeToMinutes(s.time),
      end: timeToMinutes(s.time) + Math.max(15, s.durationMinutes),
    }));

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const slots: { time: string; available: boolean }[] = [];
  for (let start = openMin; start + needed <= closeMin; start += step) {
    const end = start + needed;
    const isPastToday = dateStr === todayIso && start <= nowMinutes + 15;
    const overlaps = dayOccupied.some((occ) => start < occ.end && end > occ.start);
    slots.push({
      time: minutesToTime(start),
      available: !isPastToday && !overlaps,
    });
  }
  return slots;
}

export function buildWhatsAppBookingUrl(
  whatsappNumber: string,
  studioName: string,
  details: {
    clientName: string;
    date: string;
    time: string;
    services: SelectedServiceSnapshot[];
    totalPrice: number;
    totalDurationMinutes: number;
    notes?: string;
  }
): string {
  const digits = (whatsappNumber || '').replace(/\D/g, '');
  const phone = digits.length >= 10 ? (digits.startsWith('55') ? digits : `55${digits}`) : '5511999999999';
  const servicesLines = details.services
    .map((s) => `• ${s.name} (${formatBRL(s.price)})`)
    .join('\n');

  const msg = [
    `Olá, ${studioName}! Gostaria de confirmar meu pré-agendamento:`,
    ``,
    `Cliente: ${details.clientName}`,
    `Data: ${formatDateBR(details.date)} às ${details.time}`,
    `Duração estimada: ${formatDuration(details.totalDurationMinutes)}`,
    `Serviços:`,
    servicesLines,
    `Total estimado: ${formatBRL(details.totalPrice)}`,
    details.notes ? `Obs: ${details.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

export async function seedStudioDataIfNeeded(): Promise<boolean> {
  try {
    const configRef = doc(db, 'studio_config', 'main');
    const configSnap = await getDoc(configRef);
    const alreadySeeded = configSnap.exists() && configSnap.data()?.seeded === true;
    if (alreadySeeded) {
      await ensureDefaultAdminStaffExists();
      return false;
    }

    const batch = writeBatch(db);

    batch.set(configRef, {
      studioName: clampStr(DEFAULT_STUDIO_CONFIG.studioName, BLUEPRINT_LIMITS.STUDIO_NAME_MAX),
      tagline: clampStr(DEFAULT_STUDIO_CONFIG.tagline, BLUEPRINT_LIMITS.TAGLINE_MAX),
      heroTitle: clampStr(DEFAULT_STUDIO_CONFIG.heroTitle, 120),
      heroSubtitle: clampStr(DEFAULT_STUDIO_CONFIG.heroSubtitle, 260),
      logoUrl: DEFAULT_STUDIO_CONFIG.logoUrl,
      backgroundImageUrl: DEFAULT_STUDIO_CONFIG.backgroundImageUrl,
      heroImageUrl: DEFAULT_STUDIO_CONFIG.heroImageUrl,
      themePreset: DEFAULT_STUDIO_CONFIG.themePreset,
      bgColor: DEFAULT_STUDIO_CONFIG.bgColor,
      surfaceColor: DEFAULT_STUDIO_CONFIG.surfaceColor,
      primaryColor: DEFAULT_STUDIO_CONFIG.primaryColor,
      accentColor: DEFAULT_STUDIO_CONFIG.accentColor,
      whatsappNumber: DEFAULT_STUDIO_CONFIG.whatsappNumber,
      instagramHandle: DEFAULT_STUDIO_CONFIG.instagramHandle,
      instagramUrl: DEFAULT_STUDIO_CONFIG.instagramUrl,
      address: DEFAULT_STUDIO_CONFIG.address,
      openHour: DEFAULT_STUDIO_CONFIG.openHour,
      closeHour: DEFAULT_STUDIO_CONFIG.closeHour,
      slotIntervalMinutes: DEFAULT_STUDIO_CONFIG.slotIntervalMinutes,
      workingDays: DEFAULT_STUDIO_CONFIG.workingDays,
      seeded: true,
      updatedAt: serverTimestamp(),
    });

    for (const cat of DEFAULT_CATEGORIES) {
      batch.set(doc(db, 'categories', cat.id), {
        name: cat.name,
        description: cat.description || '',
        sortOrder: cat.sortOrder,
        active: cat.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const srv of DEFAULT_SERVICES) {
      batch.set(doc(db, 'services', srv.id), {
        categoryId: srv.categoryId,
        categoryName: srv.categoryName,
        name: srv.name,
        description: srv.description || '',
        price: srv.price,
        durationMinutes: srv.durationMinutes,
        imageUrl: srv.imageUrl || '',
        active: srv.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const car of DEFAULT_CAROUSEL) {
      batch.set(doc(db, 'carousel_items', car.id), {
        kind: car.kind,
        partnerName: car.partnerName || '',
        title: car.title,
        subtitle: car.subtitle,
        imageUrl: car.imageUrl,
        ctaLabel: car.ctaLabel || '',
        ctaUrl: car.ctaUrl || '',
        sortOrder: car.sortOrder,
        active: car.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const port of DEFAULT_PORTFOLIO) {
      batch.set(doc(db, 'portfolio_items', port.id), {
        title: port.title,
        categoryName: port.categoryName,
        clientName: port.clientName,
        comment: port.comment,
        imageUrl: port.imageUrl,
        rating: port.rating,
        procedureDate: port.procedureDate || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const giv of DEFAULT_GIVEAWAYS) {
      batch.set(doc(db, 'giveaways', giv.id), {
        title: giv.title,
        prize: giv.prize,
        description: giv.description || '',
        instagramPostUrl: giv.instagramPostUrl || '',
        pagesToFollow: giv.pagesToFollow,
        requirements: giv.requirements,
        drawDate: giv.drawDate || '',
        status: giv.status,
        winnerHandle: '',
        winnerName: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const salt = createSalt();
    const hash = await hashPassword('admin123', salt);
    batch.set(doc(db, 'staff_users', 'staff_admin'), {
      username: 'admin',
      displayName: 'Débora Araújo (Admin)',
      role: 'admin',
      passwordHash: hash,
      passwordSalt: salt,
      linkedGoogleEmail: auth.currentUser?.email || '',
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'studio_config/main');
  }
}

export async function ensureDefaultAdminStaffExists(): Promise<void> {
  try {
    const snap = await getDocs(query(collection(db, 'staff_users'), limit(1)));
    if (snap.empty) {
      const salt = createSalt();
      const hash = await hashPassword('admin123', salt);
      await setDoc(doc(db, 'staff_users', 'staff_admin'), {
        username: 'admin',
        displayName: 'Débora Araújo (Admin)',
        role: 'admin',
        passwordHash: hash,
        passwordSalt: salt,
        linkedGoogleEmail: auth.currentUser?.email || '',
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'staff_users');
  }
}

export async function saveStudioConfig(config: StudioConfig): Promise<void> {
  const path = 'studio_config/main';
  try {
    await setDoc(doc(db, 'studio_config', 'main'), {
      studioName: clampStr(config.studioName, BLUEPRINT_LIMITS.STUDIO_NAME_MAX) || 'Débora Araújo Studio',
      tagline: clampStr(config.tagline, BLUEPRINT_LIMITS.TAGLINE_MAX),
      heroTitle: clampStr(config.heroTitle, 120),
      heroSubtitle: clampStr(config.heroSubtitle, 260),
      logoUrl: clampStr(config.logoUrl, BLUEPRINT_LIMITS.IMAGE_URL_MAX),
      backgroundImageUrl: clampStr(config.backgroundImageUrl, BLUEPRINT_LIMITS.IMAGE_URL_MAX),
      heroImageUrl: clampStr(config.heroImageUrl, BLUEPRINT_LIMITS.IMAGE_URL_MAX),
      themePreset: config.themePreset,
      bgColor: BLUEPRINT_LIMITS.HEX_COLOR_REGEX.test(config.bgColor) ? config.bgColor : '#FDFBFA',
      surfaceColor: BLUEPRINT_LIMITS.HEX_COLOR_REGEX.test(config.surfaceColor) ? config.surfaceColor : '#F7F1EE',
      primaryColor: BLUEPRINT_LIMITS.HEX_COLOR_REGEX.test(config.primaryColor) ? config.primaryColor : '#B57363',
      accentColor: BLUEPRINT_LIMITS.HEX_COLOR_REGEX.test(config.accentColor) ? config.accentColor : '#D9889B',
      whatsappNumber: clampStr(config.whatsappNumber, 25),
      instagramHandle: clampStr(config.instagramHandle, 60),
      instagramUrl: clampStr(config.instagramUrl, 240),
      address: clampStr(config.address, 180),
      openHour: BLUEPRINT_LIMITS.TIME_REGEX.test(config.openHour) ? config.openHour : '08:30',
      closeHour: BLUEPRINT_LIMITS.TIME_REGEX.test(config.closeHour) ? config.closeHour : '19:00',
      slotIntervalMinutes: Math.min(120, Math.max(15, Number(config.slotIntervalMinutes) || 30)),
      workingDays: config.workingDays.slice(0, 7),
      seeded: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createBookingWithSlot(input: {
  clientUid: string;
  clientEmail?: string;
  clientName: string;
  clientPhone: string;
  date: string;
  time: string;
  services: SelectedServiceSnapshot[];
  notes?: string;
  status?: AppointmentStatus;
}): Promise<string> {
  const appointmentId = createSafeId('apt');
  const totalPrice = input.services.reduce((sum, s) => sum + Number(s.price || 0), 0);
  const totalDurationMinutes = input.services.reduce(
    (sum, s) => sum + Math.max(5, Number(s.durationMinutes || 30)),
    0
  );
  const cleanServices: SelectedServiceSnapshot[] = input.services.slice(0, 15).map((s) => ({
    id: clampStr(s.id, BLUEPRINT_LIMITS.ID_MAX),
    name: clampStr(s.name, 80),
    price: Math.max(0, Number(s.price || 0)),
    durationMinutes: Math.max(5, Number(s.durationMinutes || 30)),
  }));

  try {
    const batch = writeBatch(db);
    const status: AppointmentStatus = input.status || 'pending';

    batch.set(doc(db, 'appointments', appointmentId), {
      clientUid: clampStr(input.clientUid, BLUEPRINT_LIMITS.ID_MAX),
      clientName: clampStr(input.clientName, 80),
      clientPhone: clampStr(input.clientPhone, 25),
      clientEmail: clampStr(input.clientEmail, 120),
      date: input.date,
      time: input.time,
      services: cleanServices,
      totalPrice,
      totalDurationMinutes,
      notes: clampStr(input.notes, 400),
      status,
      isRecordedInFinance: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (status !== 'cancelled') {
      batch.set(doc(db, 'public_slots', appointmentId), {
        date: input.date,
        time: input.time,
        durationMinutes: totalDurationMinutes,
        status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return appointmentId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `appointments/${appointmentId}`);
  }
}

export async function updateAppointmentStatus(
  appointment: Appointment,
  newStatus: AppointmentStatus
): Promise<void> {
  try {
    const batch = writeBatch(db);
    const aptRef = doc(db, 'appointments', appointment.id);
    const slotRef = doc(db, 'public_slots', appointment.id);

    batch.update(aptRef, {
      status: newStatus,
      updatedAt: serverTimestamp(),
    });

    if (newStatus === 'cancelled') {
      batch.delete(slotRef);
    } else {
      const slotSnap = await getDoc(slotRef);
      if (slotSnap.exists()) {
        batch.update(slotRef, {
          status: newStatus,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(slotRef, {
          date: appointment.date,
          time: appointment.time,
          durationMinutes: appointment.totalDurationMinutes,
          status: newStatus,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `appointments/${appointment.id}`);
  }
}

export async function recordAppointmentInFinance(
  appointment: Appointment,
  paymentMethod: 'pix' | 'cartao' | 'dinheiro' | 'transferencia' = 'pix'
): Promise<void> {
  const entryId = createSafeId('fin');
  try {
    const batch = writeBatch(db);
    const serviceNames = appointment.services.map((s) => s.name).join(', ');
    batch.set(doc(db, 'financial_entries', entryId), {
      type: 'income',
      scope: 'business',
      category: 'Atendimentos',
      description: clampStr(`${appointment.clientName} - ${serviceNames}`, 160),
      amount: Math.max(0.01, Number(appointment.totalPrice)),
      date: appointment.date,
      appointmentId: appointment.id,
      paymentMethod,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'appointments', appointment.id), {
      status: 'completed',
      isRecordedInFinance: true,
      updatedAt: serverTimestamp(),
    });
    const slotRef = doc(db, 'public_slots', appointment.id);
    const slotSnap = await getDoc(slotRef);
    if (slotSnap.exists()) {
      batch.update(slotRef, {
        status: 'completed',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `financial_entries/${entryId}`);
  }
}

export async function deleteAppointmentAndSlot(appointmentId: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'appointments', appointmentId));
    batch.delete(doc(db, 'public_slots', appointmentId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `appointments/${appointmentId}`);
  }
}

export async function saveCategory(
  data: Omit<ServiceCategory, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string
): Promise<string> {
  const docId = id || createSafeId('cat');
  try {
    if (id) {
      await updateDoc(doc(db, 'categories', docId), {
        name: clampStr(data.name, 60),
        description: clampStr(data.description, 180),
        sortOrder: Number(data.sortOrder) || 1,
        active: Boolean(data.active),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'categories', docId), {
        name: clampStr(data.name, 60),
        description: clampStr(data.description, 180),
        sortOrder: Number(data.sortOrder) || 1,
        active: Boolean(data.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, `categories/${docId}`);
  }
}

export async function deleteCategory(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${id}`);
  }
}

export async function saveService(
  data: Omit<ServiceItem, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string
): Promise<string> {
  const docId = id || createSafeId('srv');
  try {
    const payload = {
      categoryId: clampStr(data.categoryId, BLUEPRINT_LIMITS.ID_MAX),
      categoryName: clampStr(data.categoryName, 60),
      name: clampStr(data.name, 80),
      description: clampStr(data.description, 240),
      price: Math.max(0, Number(data.price) || 0),
      durationMinutes: Math.max(5, Number(data.durationMinutes) || 30),
      imageUrl: clampStr(data.imageUrl, BLUEPRINT_LIMITS.IMAGE_URL_MAX),
      active: Boolean(data.active),
      updatedAt: serverTimestamp(),
    };
    if (id) {
      await updateDoc(doc(db, 'services', docId), payload);
    } else {
      await setDoc(doc(db, 'services', docId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, `services/${docId}`);
  }
}

export async function deleteService(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'services', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `services/${id}`);
  }
}

export async function saveClient(
  data: Omit<ClientProfile, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string
): Promise<string> {
  const docId = id || createSafeId('cli');
  try {
    const payload = {
      name: clampStr(data.name, 80),
      phone: clampStr(data.phone, 25),
      email: clampStr(data.email, 120),
      instagram: clampStr(data.instagram, 60),
      birthDate: clampStr(data.birthDate, 10),
      notes: clampStr(data.notes, 400),
      updatedAt: serverTimestamp(),
    };
    if (id) {
      await updateDoc(doc(db, 'clients', docId), payload);
    } else {
      await setDoc(doc(db, 'clients', docId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, `clients/${docId}`);
  }
}

export async function deleteClient(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'clients', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `clients/${id}`);
  }
}

export async function saveFinancialEntry(
  data: Omit<FinancialEntry, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string
): Promise<string> {
  const docId = id || createSafeId('fin');
  try {
    const payload = {
      type: data.type,
      scope: data.scope,
      category: clampStr(data.category, 60),
      description: clampStr(data.description, 160),
      amount: Math.max(0.01, Number(data.amount) || 0.01),
      date: data.date,
      appointmentId: clampStr(data.appointmentId, BLUEPRINT_LIMITS.ID_MAX),
      paymentMethod: data.paymentMethod || 'pix',
      updatedAt: serverTimestamp(),
    };
    if (id) {
      await updateDoc(doc(db, 'financial_entries', docId), payload);
    } else {
      await setDoc(doc(db, 'financial_entries', docId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, `financial_entries/${docId}`);
  }
}

export async function deleteFinancialEntry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'financial_entries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `financial_entries/${id}`);
  }
}

export async function savePortfolioItem(
  data: Omit<PortfolioItem, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string
): Promise<string> {
  const docId = id || createSafeId('port');
  try {
    const payload = {
      title: clampStr(data.title, 80),
      categoryName: clampStr(data.categoryName, 60),
      clientName: clampStr(data.clientName, 60),
      comment: clampStr(data.comment, 400),
      imageUrl: clampStr(data.imageUrl, BLUEPRINT_LIMITS.IMAGE_URL_MAX),
      rating: Math.min(5, Math.max(1, Number(data.rating) || 5)),
      procedureDate: clampStr(data.procedureDate, 10),
      updatedAt: serverTimestamp(),
    };
    if (id) {
      await updateDoc(doc(db, 'portfolio_items', docId), payload);
    } else {
      await setDoc(doc(db, 'portfolio_items', docId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, `portfolio_items/${docId}`);
  }
}

export async function deletePortfolioItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'portfolio_items', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `portfolio_items/${id}`);
  }
}

export async function saveCarouselItem(
  data: Omit<CarouselItem, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string
): Promise<string> {
  const docId = id || createSafeId('car');
  try {
    const payload = {
      kind: data.kind,
      partnerName: clampStr(data.partnerName, 80),
      title: clampStr(data.title, 100),
      subtitle: clampStr(data.subtitle, 240),
      imageUrl: clampStr(data.imageUrl, BLUEPRINT_LIMITS.IMAGE_URL_MAX),
      ctaLabel: clampStr(data.ctaLabel, 40),
      ctaUrl: clampStr(data.ctaUrl, 240),
      sortOrder: Number(data.sortOrder) || 1,
      active: Boolean(data.active),
      updatedAt: serverTimestamp(),
    };
    if (id) {
      await updateDoc(doc(db, 'carousel_items', docId), payload);
    } else {
      await setDoc(doc(db, 'carousel_items', docId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, `carousel_items/${docId}`);
  }
}

export async function deleteCarouselItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'carousel_items', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `carousel_items/${id}`);
  }
}

export async function saveGiveaway(
  data: Omit<Giveaway, 'id' | 'createdAt' | 'updatedAt'>,
  id?: string
): Promise<string> {
  const docId = id || createSafeId('giv');
  try {
    const payload = {
      title: clampStr(data.title, 100),
      prize: clampStr(data.prize, 160),
      description: clampStr(data.description, 400),
      instagramPostUrl: clampStr(data.instagramPostUrl, 240),
      pagesToFollow: data.pagesToFollow.slice(0, 10).map((p) => clampStr(p, 60)).filter(Boolean),
      requirements: data.requirements.slice(0, 10).map((r) => clampStr(r, 160)).filter(Boolean),
      drawDate: clampStr(data.drawDate, 10),
      status: data.status,
      winnerHandle: clampStr(data.winnerHandle, 60),
      winnerName: clampStr(data.winnerName, 80),
      updatedAt: serverTimestamp(),
    };
    if (id) {
      await updateDoc(doc(db, 'giveaways', docId), payload);
    } else {
      await setDoc(doc(db, 'giveaways', docId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, `giveaways/${docId}`);
  }
}

export async function deleteGiveaway(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'giveaways', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `giveaways/${id}`);
  }
}

export async function createGiveawayEntry(input: {
  giveawayId: string;
  participantUid: string;
  instagramHandle: string;
  name: string;
  phone?: string;
  commentPreview?: string;
}): Promise<string> {
  const docId = createSafeId('gent');
  try {
    const handle = input.instagramHandle.trim().startsWith('@')
      ? input.instagramHandle.trim()
      : `@${input.instagramHandle.trim()}`;
    await setDoc(doc(db, 'giveaway_entries', docId), {
      giveawayId: clampStr(input.giveawayId, BLUEPRINT_LIMITS.ID_MAX),
      participantUid: clampStr(input.participantUid, BLUEPRINT_LIMITS.ID_MAX),
      instagramHandle: clampStr(handle, 60),
      name: clampStr(input.name, 80),
      phone: clampStr(input.phone, 25),
      commentPreview: clampStr(input.commentPreview, 200),
      confirmedRequirements: true,
      createdAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `giveaway_entries/${docId}`);
  }
}

export async function loadGiveawayEntries(giveawayId: string): Promise<GiveawayEntry[]> {
  try {
    const q = query(
      collection(db, 'giveaway_entries'),
      where('giveawayId', '==', giveawayId),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GiveawayEntry, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'giveaway_entries');
  }
}

export async function deleteGiveawayEntry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'giveaway_entries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `giveaway_entries/${id}`);
  }
}

export async function createOrUpdateStaffUser(input: {
  id?: string;
  username: string;
  displayName: string;
  role: StaffUser['role'];
  password?: string;
  linkedGoogleEmail?: string;
  active: boolean;
  existingHash?: string;
  existingSalt?: string;
}): Promise<string> {
  const docId = input.id || createSafeId('staff');
  try {
    let passwordSalt = input.existingSalt || '';
    let passwordHash = input.existingHash || '';
    if (input.password && input.password.trim().length > 0) {
      passwordSalt = createSalt();
      passwordHash = await hashPassword(input.password.trim(), passwordSalt);
    }
    const payload = {
      username: clampStr(input.username.toLowerCase(), 40),
      displayName: clampStr(input.displayName, 80),
      role: input.role,
      passwordHash,
      passwordSalt,
      linkedGoogleEmail: clampStr(input.linkedGoogleEmail, 120),
      active: Boolean(input.active),
      updatedAt: serverTimestamp(),
    };
    if (input.id) {
      await updateDoc(doc(db, 'staff_users', docId), payload);
    } else {
      await setDoc(doc(db, 'staff_users', docId), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return docId;
  } catch (error) {
    handleFirestoreError(error, input.id ? OperationType.UPDATE : OperationType.CREATE, `staff_users/${docId}`);
  }
}

export async function deleteStaffUser(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'staff_users', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `staff_users/${id}`);
  }
}

export async function grantGoogleAdmin(uid: string, email: string, displayName?: string): Promise<void> {
  try {
    await setDoc(doc(db, 'admins', clampStr(uid, BLUEPRINT_LIMITS.ID_MAX)), {
      email: clampStr(email, 120),
      displayName: clampStr(displayName, 80),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${uid}`);
  }
}

export function exportFinancialCSV(entries: FinancialEntry[], studioName: string): void {
  const headers = ['Data', 'Carteira', 'Tipo', 'Categoria', 'Descrição', 'Pagamento', 'Valor (R$)'];
  const rows = entries.map((e) => [
    e.date,
    e.scope === 'business' ? studioName : 'Pessoal',
    e.type === 'income' ? 'Entrada' : 'Saída',
    e.category,
    `"${(e.description || '').replace(/"/g, '""')}"`,
    e.paymentMethod || 'pix',
    (e.type === 'income' ? e.amount : -e.amount).toFixed(2),
  ]);
  const csv = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `financeiro-${studioName.toLowerCase().replace(/\s+/g, '-')}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
