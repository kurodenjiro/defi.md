import { writable } from 'svelte/store';

export interface Contract {
  name: string;
  filename: string;
  type: string;
  content: string;
}

export const generatedContracts = writable<Contract[]>([]);
