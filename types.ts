export type SlideType = 'bible' | 'song' | 'custom';

export interface SlideContent {
  id?: string;
  type: SlideType;
  text: string;
  title?: string; // For songs
  reference?: string; // For bible
  version?: string; // For bible
  category?: string; // For songs
}

export interface ProgramItem {
  id: string;
  content: SlideContent;
  note?: string;
}

export interface Song {
  id: string;
  title: string;
  artist?: string;
  lyrics: string;
  category: string;
  createdAt?: any;
}

export interface BibleVersion {
  id: string;
  name: string;
  type: 'api' | 'local';
  books?: any; // For local XML structure
}

export const BIBLE_BOOKS = [
  "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth", 
  "1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", 
  "Nehemiah", "Esther", "Job", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon", 
  "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos", 
  "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", 
  "Malachi", "Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", 
  "2 Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "1 Thessalonians", 
  "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James", 
  "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation"
];

export const DEFAULT_VERSIONS: BibleVersion[] = [
  { id: 'web', name: 'World English Bible (WEB)', type: 'api' },
  { id: 'kjv', name: 'King James Version (KJV)', type: 'api' },
  { id: 'tlab', name: 'Tagalog (Ang Biblia)', type: 'api' }, // Tagalog Added
];
