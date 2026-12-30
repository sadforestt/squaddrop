import { mockRepository } from './mockRepository';
import type { SquadRepository } from './repository';
import { supabase } from './supabaseClient';
import { createSupabaseRepository } from './supabaseRepository';

/** Ohne Supabase-Zugangsdaten läuft die App mit Demo-Daten. */
export const repository: SquadRepository = supabase ? createSupabaseRepository(supabase) : mockRepository;
