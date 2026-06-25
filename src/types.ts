export interface Flashcard {
  id: string; // e.g., "m1-q1"
  question: string;
  answer: string;
}

export interface Module {
  id: number;
  title: string;
  description: string;
  questions: Flashcard[];
}

export interface ProgressState {
  learned: Record<string, boolean>; // map of flashcard ID to boolean
  currentCardIndex: Record<number, number>; // map of module ID to current active card index
  viewed: Record<string, boolean>; // map of flashcard ID to boolean
}
