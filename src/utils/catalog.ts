import { BoardThemeId, DiceStyleId, PieceStyleId, PlayerCount } from '../types';

export type CatalogCategoryTag = 'festivo' | 'clasico';

export interface BoardCatalogItem {
  id: BoardThemeId;
  name: string;
  description: string;
  coinPrice: number;
  cashPriceCents: number;
  tag: CatalogCategoryTag;
  badge?: string;
}

export interface PieceCatalogItem {
  id: PieceStyleId;
  name: string;
  description: string;
  coinPrice: number;
  cashPriceCents: number;
  tag: CatalogCategoryTag;
}

export interface DiceCatalogItem {
  id: DiceStyleId;
  name: string;
  description: string;
  coinPrice: number;
  cashPriceCents: number;
  tag: CatalogCategoryTag;
}

export const BOARD_CATALOG: BoardCatalogItem[] = [
  {
    id: 'navidad',
    name: 'Navidad Festivo',
    description: 'Franjas navideñas, muérdago en las esquinas y estrella dorada.',
    coinPrice: 0,
    cashPriceCents: 0,
    tag: 'festivo',
    badge: 'Incluido',
  },
  {
    id: 'estadio',
    name: 'Estadio Fútbol',
    description: 'Cancha verde, gradas de estadio, balón y flechas.',
    coinPrice: 120,
    cashPriceCents: 150,
    tag: 'clasico',
    badge: 'Nuevo',
  },
  {
    id: 'halloween',
    name: 'Halloween Embrujado',
    description: 'Calabazas brillantes, telarañas en las esquinas y magia nocturna.',
    coinPrice: 140,
    cashPriceCents: 180,
    tag: 'festivo',
  },
  {
    id: 'san_valentin',
    name: 'San Valentín',
    description: 'Corazones flotantes, tonos rosa rubí y centro romántico.',
    coinPrice: 140,
    cashPriceCents: 180,
    tag: 'festivo',
  },
  {
    id: 'dia_madre',
    name: 'Día de la Madre',
    description: 'Ramos de flores en cada esquina, perlas y tonos rosado dorado.',
    coinPrice: 150,
    cashPriceCents: 190,
    tag: 'festivo',
  },
  {
    id: 'dia_padre',
    name: 'Día del Padre',
    description: 'Elegante azul marino con detalles en oro, moño y raya diplomática.',
    coinPrice: 150,
    cashPriceCents: 190,
    tag: 'festivo',
  },
  {
    id: 'dia_nino',
    name: 'Día del Niño',
    description: 'Carnaval alegre con confeti de colores, globos y rehilete central.',
    coinPrice: 130,
    cashPriceCents: 160,
    tag: 'festivo',
  },
  {
    id: 'ano_nuevo',
    name: 'Año Nuevo Gala',
    description: 'Medianoche elegante con fuegos artificiales dorados y brillo estelar.',
    coinPrice: 200,
    cashPriceCents: 250,
    tag: 'festivo',
  },
  {
    id: 'pascua',
    name: 'Pascua Primaveral',
    description: 'Pradera pastel con huevitos decorados y flores de primavera.',
    coinPrice: 140,
    cashPriceCents: 180,
    tag: 'festivo',
  },
  {
    id: 'fiestas_patrias',
    name: 'Fiestas Patrias',
    description: 'Cintas rojo y blanco, escarapelas y sol dorado al centro.',
    coinPrice: 180,
    cashPriceCents: 220,
    tag: 'festivo',
  },
  {
    id: 'frostvale',
    name: 'Frostvale Nevado',
    description: 'Aldea invernal cubierta de nieve, pinos helados y cristales de hielo.',
    coinPrice: 160,
    cashPriceCents: 200,
    tag: 'festivo',
  },
  {
    id: 'campout',
    name: 'Campamento Nocturno',
    description: 'Fogatas cálidas en cada base, pinos de bosque y sendero de piedra.',
    coinPrice: 160,
    cashPriceCents: 200,
    tag: 'clasico',
  },
  {
    id: 'oceano',
    name: 'Océano Tropical',
    description: 'Arena dorada, olas turquesas, estrellas de mar y sombrilla central.',
    coinPrice: 200,
    cashPriceCents: 250,
    tag: 'clasico',
  },
  {
    id: 'jardin',
    name: 'Jardín Florido',
    description: 'Setos verdes, flores coloridas en las esquinas y meta botánica.',
    coinPrice: 220,
    cashPriceCents: 280,
    tag: 'clasico',
  },
  {
    id: 'neon',
    name: 'Neón Cyber',
    description: 'Tablero nocturno con trazos luminosos eléctricos y aros brillantes.',
    coinPrice: 260,
    cashPriceCents: 320,
    tag: 'clasico',
  },
  {
    id: 'madera',
    name: 'Madera Clásico',
    description: 'Tablero artesanal estilo madera natural con círculos concéntricos.',
    coinPrice: 120,
    cashPriceCents: 150,
    tag: 'clasico',
  },
  {
    id: 'estrellas',
    name: 'Estrellas y Flechas',
    description: 'Cuadrantes vibrantes con 4 estrellas blancas y flechas guía.',
    coinPrice: 180,
    cashPriceCents: 220,
    tag: 'clasico',
  },
  {
    id: 'magnetico',
    name: 'Magnético Real',
    description: 'Marco azul cobalto, grandes discos blancos y pozos de color.',
    coinPrice: 240,
    cashPriceCents: 300,
    tag: 'clasico',
  },
  {
    id: 'negro',
    name: 'Negro Contraste',
    description: 'Fondo oscuro elegante estilo torneo donde resaltan tus fichas.',
    coinPrice: 150,
    cashPriceCents: 180,
    tag: 'clasico',
  },
  {
    id: 'fuego_infernal',
    name: 'Infierno de Fuego',
    description: 'Llamas vivas animadas, brasas ascendentes y grietas de lava ardiente.',
    coinPrice: 160,
    cashPriceCents: 200,
    tag: 'clasico',
  },
  {
    id: 'tormenta_rayo',
    name: 'Tormenta Eléctrica',
    description: 'Relámpagos animados, energía azul eléctrica y núcleo de tormenta.',
    coinPrice: 170,
    cashPriceCents: 210,
    tag: 'clasico',
  },
  {
    id: 'galaxia_oro',
    name: 'Galaxia Dorada',
    description: 'Estrellas centelleantes, órbitas espaciales y destellos de oro.',
    coinPrice: 190,
    cashPriceCents: 240,
    tag: 'clasico',
  },
];

export const PIECE_CATALOG: PieceCatalogItem[] = [
  {
    id: 'clasica',
    name: 'Disco Clásico',
    description: 'Ficha circular brillante con aro blanco tradicional.',
    coinPrice: 0,
    cashPriceCents: 0,
    tag: 'clasico',
  },
  {
    id: 'arbolito',
    name: 'Arbolito de Navidad',
    description: 'Pino navideño con guirnalda dorada, esferas de color y estrella.',
    coinPrice: 90,
    cashPriceCents: 100,
    tag: 'festivo',
  },
  {
    id: 'calabaza',
    name: 'Calabaza Halloween',
    description: 'Calabaza encantada sonriente sobre medallón de tu color.',
    coinPrice: 100,
    cashPriceCents: 120,
    tag: 'festivo',
  },
  {
    id: 'corazon',
    name: 'Corazón San Valentín',
    description: 'Corazón luminoso con destello dorado para mesas románticas.',
    coinPrice: 100,
    cashPriceCents: 120,
    tag: 'festivo',
  },
  {
    id: 'rosa_madre',
    name: 'Rosa Día de la Madre',
    description: 'Flor abierta con hojas verdes y centro dorado en tu color.',
    coinPrice: 110,
    cashPriceCents: 130,
    tag: 'festivo',
  },
  {
    id: 'corbata_padre',
    name: 'Caballero Día del Padre',
    description: 'Bigote clásico y moño elegante con detalle dorado.',
    coinPrice: 110,
    cashPriceCents: 130,
    tag: 'festivo',
  },
  {
    id: 'globo_nino',
    name: 'Cohete Día del Niño',
    description: 'Mini cohete espacial alegre listo para despegar por el tablero.',
    coinPrice: 100,
    cashPriceCents: 120,
    tag: 'festivo',
  },
  {
    id: 'copa_anonuevo',
    name: 'Estrella Año Nuevo',
    description: 'Medallón de gala con chispas doradas de medianoche.',
    coinPrice: 130,
    cashPriceCents: 160,
    tag: 'festivo',
  },
  {
    id: 'huevo_pascua',
    name: 'Huevito de Pascua',
    description: 'Huevo pintado con zigzag festivo y orejitas primaverales.',
    coinPrice: 100,
    cashPriceCents: 120,
    tag: 'festivo',
  },
  {
    id: 'escarapela',
    name: 'Escarapela Patria',
    description: 'Insignia tricolor con pliegues y sol dorado al centro.',
    coinPrice: 120,
    cashPriceCents: 150,
    tag: 'festivo',
  },
  {
    id: 'peon',
    name: 'Peón 3D de Mesa',
    description: 'Peón clásico cónico con base ancha y cabeza esférica.',
    coinPrice: 110,
    cashPriceCents: 130,
    tag: 'clasico',
  },
  {
    id: 'estrella',
    name: 'Estrella Polar',
    description: 'Ficha grabada con estrella dorada brillante al centro.',
    coinPrice: 150,
    cashPriceCents: 180,
    tag: 'festivo',
  },
  {
    id: 'corona',
    name: 'Corona Real',
    description: 'Diseño de campeonato con emblema de corona dorada.',
    coinPrice: 220,
    cashPriceCents: 260,
    tag: 'clasico',
  },
  {
    id: 'navidena',
    name: 'Esfera Navideña',
    description: 'Adorno navideño festivo con broche de oro superior.',
    coinPrice: 260,
    cashPriceCents: 300,
    tag: 'festivo',
  },
];

export const DICE_CATALOG: DiceCatalogItem[] = [
  {
    id: 'marfil',
    name: 'Marfil Clásico',
    description: 'Dado blanco tradicional biselado con punto rojo central.',
    coinPrice: 0,
    cashPriceCents: 0,
    tag: 'clasico',
  },
  {
    id: 'kringle',
    name: 'Kringle Navideño',
    description: 'Dado festivo rojo y oro con acebo y números dorados enmarcados.',
    coinPrice: 120,
    cashPriceCents: 150,
    tag: 'festivo',
  },
  {
    id: 'jinglehorn',
    name: 'Duende y Regalos',
    description: 'Dado verde esmeralda con lazos dorados y numeración navideña.',
    coinPrice: 140,
    cashPriceCents: 170,
    tag: 'festivo',
  },
  {
    id: 'halloween_dado',
    name: 'Noche de Halloween',
    description: 'Cubo morado y naranja neón con telaraña y números brillantes.',
    coinPrice: 130,
    cashPriceCents: 160,
    tag: 'festivo',
  },
  {
    id: 'valentin_dado',
    name: 'San Valentín Rubí',
    description: 'Dado rosa romántico con corazones en las esquinas y marco dorado.',
    coinPrice: 130,
    cashPriceCents: 160,
    tag: 'festivo',
  },
  {
    id: 'madre_dado',
    name: 'Flores de Mamá',
    description: 'Cubo perlado floral en rosa y oro dedicado al Día de la Madre.',
    coinPrice: 140,
    cashPriceCents: 170,
    tag: 'festivo',
  },
  {
    id: 'padre_dado',
    name: 'Caballero de Papá',
    description: 'Diseño azul marino y bronce con corbata estilizada y números oro.',
    coinPrice: 140,
    cashPriceCents: 170,
    tag: 'festivo',
  },
  {
    id: 'nino_dado',
    name: 'Fiesta del Niño',
    description: 'Cubo celeste lleno de confeti multicolor y números divertidos.',
    coinPrice: 120,
    cashPriceCents: 150,
    tag: 'festivo',
  },
  {
    id: 'anonuevo_dado',
    name: 'Gala Año Nuevo',
    description: 'Negro de gala y champán dorado con chispas de fuegos artificiales.',
    coinPrice: 180,
    cashPriceCents: 220,
    tag: 'festivo',
  },
  {
    id: 'pascua_dado',
    name: 'Pascua Primavera',
    description: 'Cubo menta y lavanda con ondas pastel y flores primaverales.',
    coinPrice: 130,
    cashPriceCents: 160,
    tag: 'festivo',
  },
  {
    id: 'patrias_dado',
    name: 'Dado Patrio',
    description: 'Diseño bicolor rojo y blanco con ribete dorado y sol central.',
    coinPrice: 150,
    cashPriceCents: 180,
    tag: 'festivo',
  },
  {
    id: 'polar',
    name: 'Polar Glacial',
    description: 'Cubo de hielo escarchado con copos y números azul cristal.',
    coinPrice: 160,
    cashPriceCents: 200,
    tag: 'festivo',
  },
  {
    id: 'gamer',
    name: 'Gamer Neón',
    description: 'Cubo oscuro cibernético con circuitos neón y brillo eléctrico.',
    coinPrice: 200,
    cashPriceCents: 250,
    tag: 'clasico',
  },
  {
    id: 'iluminado',
    name: 'Dado Iluminado Real',
    description: 'Diseño vitral real en zafiro, rubí y filigrana de oro.',
    coinPrice: 260,
    cashPriceCents: 320,
    tag: 'clasico',
  },
  {
    id: 'madera_dado',
    name: 'Madera Tallada',
    description: 'Cubo de roble natural con puntos en tono crema.',
    coinPrice: 90,
    cashPriceCents: 100,
    tag: 'clasico',
  },
  {
    id: 'rubi',
    name: 'Rubí Navideño',
    description: 'Dado escarlata brillante con puntos blancos nítidos.',
    coinPrice: 130,
    cashPriceCents: 160,
    tag: 'clasico',
  },
  {
    id: 'esmeralda',
    name: 'Esmeralda Dorado',
    description: 'Verde bosque metálico con puntos en oro.',
    coinPrice: 180,
    cashPriceCents: 220,
    tag: 'clasico',
  },
  {
    id: 'obsidiana',
    name: 'Obsidiana y Oro',
    description: 'Negro mate de lujo con puntos dorados brillantes.',
    coinPrice: 240,
    cashPriceCents: 290,
    tag: 'clasico',
  },
];

export function calculateCoinReward(
  won: boolean,
  playerCount: PlayerCount,
  stakeCents: number,
  quitting: boolean
): number {
  if (quitting) return 0;
  if (!won) return 15; // Participation bonus
  const baseByPlayers: Record<PlayerCount, number> = {
    2: 50,
    3: 80,
    4: 120,
  };
  const stakeBonus = stakeCents > 0 ? 30 : 0;
  return baseByPlayers[playerCount] + stakeBonus;
}
