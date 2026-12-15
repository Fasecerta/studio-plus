import {
  CarouselItem,
  Giveaway,
  PortfolioItem,
  ServiceCategory,
  ServiceItem,
  StudioConfig,
} from '../types';

export const STUDIO_MEDIA = {
  hero: '/src/assets/images/hero_beauty_studio_1797299306492.jpg',
  flyer: '/assets/aistudio/IMG-20261214-WA0000_0d24a432.jpg',
  nails: '/src/assets/images/service_nails_manicure_1797299305447.jpg',
  brows: '/src/assets/images/service_brows_lashes_1797299304589.jpg',
  hairSpa: '/src/assets/images/service_hair_spa_1797299306726.jpg',
  partnerBanner: '/src/assets/images/promo_carousel_partner_1797299305008.jpg',
};

export const DEFAULT_STUDIO_CONFIG: StudioConfig = {
  studioName: 'Débora Araújo Studio',
  tagline: 'Cuide de você!',
  heroTitle: 'Beleza, cuidado e horários pensados para você',
  heroSubtitle:
    'Confira a agenda disponível em tempo real, combine mais de um procedimento no mesmo atendimento e confirme seu pré-agendamento direto pelo WhatsApp.',
  logoUrl: '',
  backgroundImageUrl: '',
  heroImageUrl: STUDIO_MEDIA.hero,
  themePreset: 'rose-gold',
  bgColor: '#FDFBFA',
  surfaceColor: '#F7F1EE',
  primaryColor: '#B57363',
  accentColor: '#D9889B',
  whatsappNumber: '5511999999999',
  instagramHandle: '@deboraaraujostudio',
  instagramUrl: 'https://instagram.com',
  address: 'Atendimento com hora marcada',
  openHour: '08:30',
  closeHour: '19:00',
  slotIntervalMinutes: 30,
  workingDays: [1, 2, 3, 4, 5, 6],
  seeded: false,
};

export const DEFAULT_CATEGORIES: ServiceCategory[] = [
  {
    id: 'cat_unhas',
    name: 'Unhas & Manicure',
    description: 'Manicure, pedicure, esmaltação em gel e cuidados completos.',
    sortOrder: 1,
    active: true,
  },
  {
    id: 'cat_sobrancelhas',
    name: 'Design de Sobrancelhas',
    description: 'Mapeamento facial, design com henna e alinhamento natural.',
    sortOrder: 2,
    active: true,
  },
  {
    id: 'cat_cabelo',
    name: 'Cabelo & Tratamentos',
    description: 'Hidratações botânicas, escova modelada e finalização.',
    sortOrder: 3,
    active: true,
  },
  {
    id: 'cat_depilacao',
    name: 'Depilação',
    description: 'Cera morna suave e preparo calmante para a pele.',
    sortOrder: 4,
    active: true,
  },
];

export const DEFAULT_SERVICES: ServiceItem[] = [
  {
    id: 'srv_manicure_pedicure',
    categoryId: 'cat_unhas',
    categoryName: 'Unhas & Manicure',
    name: 'Manicure e Pedicure Completa',
    description: 'Cutilagem delicada, hidratação e esmaltação tradicional.',
    price: 70,
    durationMinutes: 60,
    imageUrl: STUDIO_MEDIA.nails,
    active: true,
  },
  {
    id: 'srv_esmaltacao_gel',
    categoryId: 'cat_unhas',
    categoryName: 'Unhas & Manicure',
    name: 'Esmaltação em Gel Rosé',
    description: 'Brilho duradouro e acabamento impecável por até 20 dias.',
    price: 90,
    durationMinutes: 60,
    imageUrl: STUDIO_MEDIA.nails,
    active: true,
  },
  {
    id: 'srv_design_sobrancelhas',
    categoryId: 'cat_sobrancelhas',
    categoryName: 'Design de Sobrancelhas',
    name: 'Design Personalizado de Sobrancelhas',
    description: 'Visagismo respeitando a simetria natural do seu rosto.',
    price: 45,
    durationMinutes: 30,
    imageUrl: STUDIO_MEDIA.brows,
    active: true,
  },
  {
    id: 'srv_design_henna',
    categoryId: 'cat_sobrancelhas',
    categoryName: 'Design de Sobrancelhas',
    name: 'Design com Henna ou Brow Lamination',
    description: 'Definição suave, preenchimento e alinhamento dos fios.',
    price: 65,
    durationMinutes: 45,
    imageUrl: STUDIO_MEDIA.brows,
    active: true,
  },
  {
    id: 'srv_escova_hidratacao',
    categoryId: 'cat_cabelo',
    categoryName: 'Cabelo & Tratamentos',
    name: 'Escova Modelada + Nutrição Botânica',
    description: 'Tratamento nutritivo de brilho intenso com finalização.',
    price: 95,
    durationMinutes: 60,
    imageUrl: STUDIO_MEDIA.hairSpa,
    active: true,
  },
  {
    id: 'srv_depilacao_combo',
    categoryId: 'cat_depilacao',
    categoryName: 'Depilação',
    name: 'Depilação Axilas + Meia Perna',
    description: 'Cera morna hipoalergênica com loção calmante pós-sessão.',
    price: 65,
    durationMinutes: 45,
    imageUrl: STUDIO_MEDIA.hairSpa,
    active: true,
  },
  {
    id: 'srv_depilacao_buco',
    categoryId: 'cat_depilacao',
    categoryName: 'Depilação',
    name: 'Depilação Facial / Buço',
    description: 'Remoção delicada para pele sensível.',
    price: 25,
    durationMinutes: 30,
    imageUrl: STUDIO_MEDIA.brows,
    active: true,
  },
];

export const DEFAULT_CAROUSEL: CarouselItem[] = [
  {
    id: 'car_agenda_aberta',
    kind: 'promo',
    partnerName: 'Débora Araújo Studio',
    title: 'Agenda Aberta para esta Semana',
    subtitle:
      'Garanta seu horário com antecedência em Manicure, Design de Sobrancelhas, Cabelo e Depilação.',
    imageUrl: STUDIO_MEDIA.flyer,
    ctaLabel: 'Ver horários livres',
    ctaUrl: '#agenda',
    sortOrder: 1,
    active: true,
  },
  {
    id: 'car_parceria_aurora',
    kind: 'partner',
    partnerName: 'Parceria Aurora & Lumina Skincare',
    title: '15% OFF na Linha Hidratante Pós-Procedimento',
    subtitle:
      'Clientes agendadas no estúdio recebem cupom exclusivo em séruns e cremes faciais da nossa marca parceira.',
    imageUrl: STUDIO_MEDIA.partnerBanner,
    ctaLabel: 'Agendar e garantir',
    ctaUrl: '#servicos',
    sortOrder: 2,
    active: true,
  },
  {
    id: 'car_combo_autocuidado',
    kind: 'promo',
    partnerName: 'Combo da Semana',
    title: 'Combine Unhas + Sobrancelhas no Mesmo Horário',
    subtitle:
      'Selecione dois ou mais serviços de qualquer modalidade e o sistema reserva o tempo contínuo ideal para você.',
    imageUrl: STUDIO_MEDIA.nails,
    ctaLabel: 'Montar meu combo',
    ctaUrl: '#servicos',
    sortOrder: 3,
    active: true,
  },
];

export const DEFAULT_PORTFOLIO: PortfolioItem[] = [
  {
    id: 'port_unhas_rose',
    title: 'Esmaltação em Gel Rosé Natural',
    categoryName: 'Unhas & Manicure',
    clientName: 'Juliana Mendes',
    comment:
      'Atendimento impecável, super caprichosa e delicada! Minhas unhas duraram intactas por três semanas.',
    imageUrl: STUDIO_MEDIA.nails,
    rating: 5,
    procedureDate: '2026-12-08',
  },
  {
    id: 'port_sobrancelhas',
    title: 'Design de Sobrancelhas & Alinhamento',
    categoryName: 'Design de Sobrancelhas',
    clientName: 'Camila Ferreira',
    comment:
      'Ficou super natural e harmônico com meu rosto. Amei o cuidado em cada detalhe do procedimento.',
    imageUrl: STUDIO_MEDIA.brows,
    rating: 5,
    procedureDate: '2026-12-10',
  },
  {
    id: 'port_ritual_capilar',
    title: 'Nutrição Botânica & Spa Capilar',
    categoryName: 'Cabelo & Tratamentos',
    clientName: 'Beatriz Oliveira',
    comment:
      'Ambiente acolhedor, cheirinho maravilhoso e meu cabelo saiu com um brilho incrível.',
    imageUrl: STUDIO_MEDIA.hairSpa,
    rating: 5,
    procedureDate: '2026-12-12',
  },
];

export const DEFAULT_GIVEAWAYS: Giveaway[] = [
  {
    id: 'giv_dia_beleza',
    title: 'Sorteio Especial Dia de Beleza',
    prize: 'Manicure Completa + Design de Sobrancelhas + Hidratação',
    description:
      'Concorra a um dia completo de cuidados no estúdio! Cumpra os requisitos no Instagram oficial e confirme sua participação abaixo.',
    instagramPostUrl: 'https://instagram.com',
    pagesToFollow: ['@deboraaraujostudio', '@auroraskincare.oficial'],
    requirements: [
      'Seguir as páginas listadas acima no Instagram',
      'Curtir a foto oficial do sorteio no perfil do estúdio',
      'Comentar marcando 2 amigas no post oficial (não vale perfil fake ou loja)',
    ],
    drawDate: '2026-12-28',
    status: 'active',
  },
];
