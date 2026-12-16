export type Source = {
  id: string;
  source_file: string;
  page: number;
  paragraph: number;
  text_excerpt: string;
  url?: string;
};
export type Turn = {
  question: string;
  file?: string;
  answer?: string;
  sources?: Source[];
};
export type Thread = { id: string; turns: Turn[] };
