import { mockRepository } from './mockRepository';
import type { SquadRepository } from './repository';

/** Hier später die Supabase-Variante einsetzen. */
export const repository: SquadRepository = mockRepository;
