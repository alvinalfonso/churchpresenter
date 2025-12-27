import { BibleVersion, Song } from '../types';

const DB_NAME = 'ChurchPresenterDB';
const BIBLE_STORE = 'local_bibles';
const SONG_STORE = 'songs';

const initDB = (): Promise<IDBDatabase> => {
    return new Promise((resolve, reject) => {
        // Bump version to 2 to trigger upgrade for songs store
        const request = indexedDB.open(DB_NAME, 2);
        
        request.onupgradeneeded = (event) => {
            const db = (event.target as IDBOpenDBRequest).result;
            
            // Create Bible Store if it doesn't exist
            if (!db.objectStoreNames.contains(BIBLE_STORE)) {
                db.createObjectStore(BIBLE_STORE, { keyPath: 'id' });
            }

            // Create Song Store if it doesn't exist
            if (!db.objectStoreNames.contains(SONG_STORE)) {
                db.createObjectStore(SONG_STORE, { keyPath: 'id' });
            }
        };
        
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
};

// --- BIBLE FUNCTIONS ---

export const saveLocalBible = async (bibleData: BibleVersion): Promise<void> => {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(BIBLE_STORE, 'readwrite');
        tx.objectStore(BIBLE_STORE).put(bibleData);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject();
    });
};

export const getLocalBibles = async (): Promise<BibleVersion[]> => {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(BIBLE_STORE, 'readonly');
        const req = tx.objectStore(BIBLE_STORE).getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject();
    });
};

export const deleteLocalBible = async (id: string): Promise<void> => {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(BIBLE_STORE, 'readwrite');
        tx.objectStore(BIBLE_STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject();
    });
};

// --- SONG FUNCTIONS ---

export const saveSong = async (song: Song): Promise<void> => {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(SONG_STORE, 'readwrite');
        tx.objectStore(SONG_STORE).put(song);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject();
    });
};

export const getSongs = async (): Promise<Song[]> => {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(SONG_STORE, 'readonly');
        const req = tx.objectStore(SONG_STORE).getAll();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject();
    });
};

export const deleteSong = async (id: string): Promise<void> => {
    const db = await initDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(SONG_STORE, 'readwrite');
        tx.objectStore(SONG_STORE).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject();
    });
};

// --- UTILITIES ---

export const downloadTextFile = (filename: string, content: string) => {
    const element = document.createElement("a");
    const file = new Blob([content], {type: 'text/plain'});
    element.href = URL.createObjectURL(file);
    element.download = filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
};