import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
    BookOpen, Music, Monitor, Type, Settings, Search, Plus, Save, 
    Trash2, Maximize2, Minimize2, Edit3, Download,
    Power, Globe, FolderInput, FileText, Database, ListVideo, Image as ImageIcon,
    RefreshCw, Play, XCircle
} from 'lucide-react';

// Types and Services
import { SlideContent, ProgramItem, Song, BIBLE_BOOKS, DEFAULT_VERSIONS, BibleVersion } from './types';
import { 
    saveLocalBible, getLocalBibles, deleteLocalBible, 
    downloadTextFile, saveSong, getSongs, deleteSong 
} from './services/dbService';
import { PROJECTOR_HTML_TEMPLATE } from './components/Projector';

function App() {
    // --- Global State ---
    const [activeTab, setActiveTab] = useState('bible');
    const [liveContent, setLiveContent] = useState<SlideContent | null>(null);
    const [program, setProgram] = useState<ProgramItem[]>([]);
    
    // --- Settings State ---
    const [fontSize, setFontSize] = useState(60);
    const [bgImage, setBgImage] = useState<string | null>(null); // URL of uploaded image
    const [bgImageFile, setBgImageFile] = useState<File | null>(null);

    // --- Data State ---
    const [localBibles, setLocalBibles] = useState<BibleVersion[]>([]);
    const [songs, setSongs] = useState<Song[]>([]);

    // --- View Specific State ---
    // Bible
    const [bibleBook, setBibleBook] = useState('John');
    const [bibleChapter, setBibleChapter] = useState('3');
    const [bibleVerse, setBibleVerse] = useState('16');
    const [bibleVersion, setBibleVersion] = useState('web');
    const [biblePreview, setBiblePreview] = useState<SlideContent | null>(null);
    const [isLoadingBible, setIsLoadingBible] = useState(false);

    // Song
    const [songSearch, setSongSearch] = useState('');
    const [selectedSong, setSelectedSong] = useState<Song | null>(null);
    const [isEditingSong, setIsEditingSong] = useState(false);
    const [editSongData, setEditSongData] = useState<Partial<Song>>({});
    
    // Custom
    const [customText, setCustomText] = useState('');

    const projectorWindowRef = useRef<Window | null>(null);

    // --- Effects ---

    // Load Data
    useEffect(() => {
        // Load Bibles
        getLocalBibles().then(setLocalBibles);
        // Load Songs
        refreshSongs();
    }, []);

    const refreshSongs = () => {
        getSongs().then(list => {
            setSongs(list.sort((a, b) => a.title.localeCompare(b.title)));
        });
    };

    // Update Projector
    useEffect(() => {
        const win = projectorWindowRef.current;
        if (!win || win.closed) return;

        const container = win.document.getElementById('slide-container');
        const contentDiv = win.document.getElementById('content');
        const overlay = win.document.getElementById('bg-overlay');
        
        if (!container || !contentDiv || !overlay) return;

        // Background
        if (bgImage) {
            container.style.backgroundImage = `url(${bgImage})`;
            overlay.style.display = 'block'; // Ensure text is readable
        } else {
            container.style.backgroundImage = 'none';
            container.style.backgroundColor = 'black';
            overlay.style.display = 'none';
        }

        // Content
        if (!liveContent) {
            contentDiv.innerHTML = '';
            return;
        }

        let html = '';
        const baseStyle = `font-family: 'Inter', sans-serif; font-weight: bold; font-size: ${fontSize}px; color: white; line-height: 1.2;`;
        
        if (liveContent.type === 'bible') {
             html = `
                <h1 class="fade-in" style="${baseStyle} font-family: 'Merriweather', serif;">${liveContent.text}</h1>
                <div class="fade-in" style="font-size: 0.5em; opacity: 0.8; margin-top: 40px; text-transform: uppercase; letter-spacing: 2px; border-top: 1px solid rgba(255,255,255,0.5); display: inline-block; padding-top: 10px; color: white;">
                    ${liveContent.reference} <span style="font-size: 0.6em; opacity: 0.7; margin-left: 10px;">${liveContent.version}</span>
                </div>
            `;
        } else {
            html = `<h1 class="fade-in" style="${baseStyle}">${liveContent.text}</h1>`;
            if (liveContent.title) {
                html += `<div class="fade-in" style="position: fixed; bottom: 30px; right: 40px; font-size: 20px; opacity: 0.5; color: white;">${liveContent.title}</div>`;
            }
        }
        contentDiv.innerHTML = html;

    }, [liveContent, fontSize, bgImage]);


    // --- Handlers ---

    // Projector
    const openProjector = () => {
        const win = window.open('', 'ChurchProjector', 'width=1920,height=1080');
        if (win) {
            win.document.write(PROJECTOR_HTML_TEMPLATE);
            win.document.close();
            projectorWindowRef.current = win;
            // Force update immediately
            setTimeout(() => setLiveContent(liveContent), 500);
        }
    };

    const handleThemeUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const url = URL.createObjectURL(file);
            setBgImage(url);
            setBgImageFile(file);
        }
    };

    const addToProgram = (content: SlideContent) => {
        const newItem: ProgramItem = {
            id: Date.now().toString(),
            content,
            note: content.type === 'bible' ? content.reference : content.title || 'Slide'
        };
        setProgram(prev => [...prev, newItem]);
    };

    const removeFromProgram = (id: string) => {
        setProgram(prev => prev.filter(p => p.id !== id));
    };

    // Bible Logic
    const fetchBibleVerse = async () => {
        setIsLoadingBible(true);
        const refStr = `${bibleBook} ${bibleChapter}:${bibleVerse}`;
        
        // 1. Check Local
        const local = localBibles.find(b => b.id === bibleVersion);
        if (local && local.books) {
             // Simple lookup logic for Zefania XML structure
             let bookKey = Object.keys(local.books).find(b => b.toLowerCase().includes(bibleBook.toLowerCase()));
             if (bookKey) {
                 const txt = local.books[bookKey][bibleChapter]?.[bibleVerse];
                 if (txt) {
                     setBiblePreview({
                         type: 'bible',
                         text: txt,
                         reference: refStr,
                         version: local.name
                     });
                     setIsLoadingBible(false);
                     return;
                 }
             }
        }

        // 2. Check API
        if (!bibleVersion.startsWith('local-')) {
            try {
                const query = `${bibleBook}+${bibleChapter}:${bibleVerse}`;
                const res = await fetch(`https://bible-api.com/${query}?translation=${bibleVersion}`);
                const data = await res.json();
                if (data.text) {
                     setBiblePreview({
                         type: 'bible',
                         text: data.text.trim(),
                         reference: data.reference,
                         version: bibleVersion.toUpperCase()
                     });
                     setIsLoadingBible(false);
                     return;
                }
            } catch (e) { console.error(e); }
        }

        setBiblePreview({ type: 'bible', text: 'Verse not found.', reference: 'Error', version: '' });
        setIsLoadingBible(false);
    };

    // Song Logic
    const handleSaveSong = async () => {
        if (!editSongData.title || !editSongData.lyrics) return;
        
        const songToSave: Song = {
            id: selectedSong ? selectedSong.id : Date.now().toString(),
            title: editSongData.title,
            artist: editSongData.artist || '',
            lyrics: editSongData.lyrics,
            category: editSongData.category || 'Normal',
            createdAt: selectedSong ? selectedSong.createdAt : new Date().toISOString()
        };

        await saveSong(songToSave);
        refreshSongs();
        
        setIsEditingSong(false);
        setEditSongData({});
        setSelectedSong(null);
    };

    const handleDeleteSong = async (id: string) => {
        if (!confirm("Delete song?")) return;
        await deleteSong(id);
        refreshSongs();
        if (selectedSong?.id === id) setSelectedSong(null);
    };

    const handleImportBible = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        
        const text = await file.text();
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(text, "text/xml");
        
        const bibleName = xmlDoc.querySelector("bibleName")?.textContent || file.name.replace('.xml','');
        const books: any = {};
        
        xmlDoc.querySelectorAll("BIBLEBOOK").forEach(b => {
            const bName = b.getAttribute("bname");
            if(bName) {
                books[bName] = {};
                b.querySelectorAll("CHAPTER").forEach(c => {
                    const cNum = c.getAttribute("cnumber");
                    if(cNum) {
                        books[bName][cNum] = {};
                        c.querySelectorAll("VERS").forEach(v => {
                            const vNum = v.getAttribute("vnumber");
                            if(vNum && v.textContent) books[bName][cNum][vNum] = v.textContent;
                        });
                    }
                });
            }
        });

        const newBible: BibleVersion = { id: `local-${Date.now()}`, name: bibleName, type: 'local', books };
        await saveLocalBible(newBible);
        setLocalBibles(prev => [...prev, newBible]);
        alert("Bible Imported!");
    };


    // --- Render Components ---

    const NavButton = ({ id, icon: Icon, label }: any) => (
        <button 
            onClick={() => setActiveTab(id)}
            className={`flex items-center w-full p-3 mb-2 rounded-lg transition-all ${activeTab === id ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-400 hover:bg-gray-800 hover:text-white'}`}
        >
            <Icon size={20} className="mr-3" />
            <span className="font-medium text-sm">{label}</span>
        </button>
    );

    return (
        <div className="flex flex-col h-screen bg-gray-950 text-gray-100 font-sans">
            {/* Header */}
            <header className="flex items-center justify-between px-6 py-3 bg-gray-900 border-b border-gray-800 shrink-0">
                <div className="flex items-center space-x-3">
                    <Monitor className="text-blue-500" />
                    <div>
                        <h1 className="text-lg font-bold tracking-tight">Church Presenter <span className="text-blue-500">Pro</span></h1>
                    </div>
                </div>
                <div className="flex items-center space-x-3">
                    <button onClick={openProjector} className="flex items-center px-4 py-2 bg-gray-800 text-gray-300 rounded hover:bg-gray-700 border border-gray-700 text-sm font-medium transition-colors">
                        <Monitor size={16} className="mr-2" /> Open Projector
                    </button>
                    <button 
                        onClick={() => setLiveContent(null)}
                        className={`flex items-center px-4 py-2 rounded text-sm font-bold transition-all ${!liveContent ? 'bg-red-900/50 text-red-500 border border-red-900 cursor-not-allowed' : 'bg-red-600 text-white hover:bg-red-500'}`}
                    >
                        <Power size={16} className="mr-2" /> Blackout
                    </button>
                </div>
            </header>

            <div className="flex flex-1 overflow-hidden">
                {/* Sidebar */}
                <nav className="w-64 bg-[#0f1115] border-r border-gray-800 p-4 flex flex-col shrink-0">
                    <div className="space-y-1">
                        <NavButton id="bible" icon={BookOpen} label="Bible" />
                        <NavButton id="songs" icon={Music} label="Songbook" />
                        <NavButton id="custom" icon={Type} label="Custom Slide" />
                        <NavButton id="program" icon={ListVideo} label="Program" />
                        <NavButton id="settings" icon={Settings} label="Settings" />
                    </div>
                    
                    <div className="mt-auto pt-6 border-t border-gray-800">
                        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Live Controls</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs text-gray-400 mb-1 block">Font Size ({fontSize}px)</label>
                                <input type="range" min="30" max="150" value={fontSize} onChange={(e) => setFontSize(parseInt(e.target.value))} className="w-full accent-blue-500 h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer" />
                            </div>
                        </div>
                    </div>
                </nav>

                {/* Main Content Area */}
                <main className="flex-1 flex overflow-hidden">
                    <div className="flex-1 bg-gray-900 p-6 flex flex-col overflow-y-auto relative">
                        
                        {/* BIBLE VIEW */}
                        {activeTab === 'bible' && (
                            <div className="max-w-2xl mx-auto w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
                                <div className="grid grid-cols-12 gap-4">
                                    <div className="col-span-5">
                                        <label className="block text-xs font-medium text-gray-500 mb-1">Book</label>
                                        <select value={bibleBook} onChange={(e) => setBibleBook(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded text-white p-2.5 outline-none focus:border-blue-500">
                                            {BIBLE_BOOKS.map(b => <option key={b} value={b}>{b}</option>)}
                                        </select>
                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-xs font-medium text-gray-500 mb-1">Ch.</label>
                                        <input type="number" value={bibleChapter} onChange={(e) => setBibleChapter(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded text-white p-2.5 outline-none focus:border-blue-500" />
                                    </div>
                                    <div className="col-span-2">
                                        <label className="block text-xs font-medium text-gray-500 mb-1">Vs.</label>
                                        <input type="number" value={bibleVerse} onChange={(e) => setBibleVerse(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded text-white p-2.5 outline-none focus:border-blue-500" />
                                    </div>
                                    <div className="col-span-3">
                                        <label className="block text-xs font-medium text-gray-500 mb-1">Version</label>
                                        <select value={bibleVersion} onChange={(e) => setBibleVersion(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded text-white p-2.5 outline-none focus:border-blue-500">
                                            <optgroup label="Online API">
                                                {DEFAULT_VERSIONS.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                                            </optgroup>
                                            {localBibles.length > 0 && (
                                                <optgroup label="Local (Offline)">
                                                    {localBibles.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                                                </optgroup>
                                            )}
                                        </select>
                                    </div>
                                </div>

                                <button onClick={fetchBibleVerse} disabled={isLoadingBible} className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium shadow-lg transition-all flex justify-center items-center">
                                    {isLoadingBible ? <RefreshCw className="animate-spin mr-2" /> : <Search className="mr-2" size={18} />} 
                                    Find Verse
                                </button>

                                {biblePreview && (
                                    <div className="bg-gray-800 rounded-xl border border-gray-700 shadow-2xl overflow-hidden">
                                        <div className="p-6">
                                            <div className="flex justify-between items-center mb-4 text-gray-400 text-sm uppercase tracking-wider font-bold">
                                                <span>{biblePreview.reference}</span>
                                                <span>{biblePreview.version}</span>
                                            </div>
                                            <p className="text-xl font-serif leading-relaxed text-gray-100">{biblePreview.text}</p>
                                        </div>
                                        <div className="bg-gray-750 p-4 flex justify-end space-x-3">
                                            <button onClick={() => addToProgram(biblePreview)} className="px-4 py-2 text-gray-300 hover:text-white hover:bg-gray-700 rounded flex items-center transition-colors">
                                                <Plus size={16} className="mr-2" /> Add to Program
                                            </button>
                                            <button onClick={() => setLiveContent(biblePreview)} className="px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded font-medium flex items-center shadow-lg transition-colors">
                                                <Monitor size={16} className="mr-2" /> Go Live
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* SONGS VIEW */}
                        {activeTab === 'songs' && (
                            <div className="flex flex-col h-full animate-in fade-in slide-in-from-bottom-4 duration-300">
                                {!isEditingSong && !selectedSong ? (
                                    <>
                                        <div className="flex space-x-2 mb-4">
                                            <div className="relative flex-1">
                                                <Search className="absolute left-3 top-3 text-gray-500" size={18} />
                                                <input 
                                                    type="text" 
                                                    placeholder="Search songs..." 
                                                    value={songSearch}
                                                    onChange={(e) => setSongSearch(e.target.value)}
                                                    className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 text-white p-2.5 outline-none focus:border-blue-500"
                                                />
                                            </div>
                                            <button onClick={() => { setIsEditingSong(true); setEditSongData({}); }} className="px-4 bg-green-600 hover:bg-green-500 text-white rounded-lg flex items-center shadow-lg">
                                                <Plus size={20} />
                                            </button>
                                        </div>
                                        <div className="flex-1 overflow-y-auto bg-gray-800 rounded-xl border border-gray-700">
                                            <ul className="divide-y divide-gray-700">
                                                {songs.filter(s => s.title.toLowerCase().includes(songSearch.toLowerCase())).map(song => (
                                                    <li key={song.id} onClick={() => setSelectedSong(song)} className="p-4 hover:bg-gray-700 cursor-pointer transition-colors flex justify-between items-center group">
                                                        <div>
                                                            <div className="font-medium text-white group-hover:text-blue-400 transition-colors">{song.title}</div>
                                                            <div className="text-xs text-gray-500">{song.artist}</div>
                                                        </div>
                                                        <span className="text-xs bg-gray-900 text-gray-400 px-2 py-1 rounded border border-gray-800">{song.category}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </>
                                ) : isEditingSong ? (
                                    <div className="flex flex-col h-full space-y-4">
                                        <h2 className="text-xl font-bold flex items-center"><Edit3 className="mr-2" size={20} /> {selectedSong ? 'Edit Song' : 'New Song'}</h2>
                                        <input type="text" placeholder="Title" value={editSongData.title || ''} onChange={e => setEditSongData({...editSongData, title: e.target.value})} className="bg-gray-800 border border-gray-700 p-3 rounded text-white" />
                                        <div className="flex space-x-2">
                                            <input type="text" placeholder="Artist" value={editSongData.artist || ''} onChange={e => setEditSongData({...editSongData, artist: e.target.value})} className="flex-1 bg-gray-800 border border-gray-700 p-3 rounded text-white" />
                                            <select value={editSongData.category || 'Normal'} onChange={e => setEditSongData({...editSongData, category: e.target.value})} className="bg-gray-800 border border-gray-700 p-3 rounded text-white">
                                                <option>Normal</option><option>Joyful</option><option>Solemn</option><option>Medley</option>
                                            </select>
                                        </div>
                                        <textarea placeholder="Lyrics..." value={editSongData.lyrics || ''} onChange={e => setEditSongData({...editSongData, lyrics: e.target.value})} className="flex-1 bg-gray-800 border border-gray-700 p-4 rounded text-white font-mono" />
                                        <div className="flex justify-end space-x-2">
                                            <button onClick={() => { setIsEditingSong(false); setEditSongData({}); }} className="px-4 py-2 text-gray-400">Cancel</button>
                                            <button onClick={handleSaveSong} className="px-6 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded font-medium shadow-lg">Save</button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col h-full">
                                        <div className="flex justify-between items-start mb-4">
                                            <button onClick={() => setSelectedSong(null)} className="text-gray-400 hover:text-white flex items-center text-sm"><XCircle size={16} className="mr-1"/> Back to List</button>
                                            <div className="flex space-x-2">
                                                <button onClick={() => downloadTextFile(`${selectedSong?.title}.txt`, selectedSong?.lyrics || '')} className="p-2 text-gray-400 hover:text-white" title="Export to Computer"><Download size={18} /></button>
                                                <button onClick={() => { setEditSongData(selectedSong!); setIsEditingSong(true); }} className="p-2 text-gray-400 hover:text-white"><Edit3 size={18} /></button>
                                                <button onClick={() => selectedSong && handleDeleteSong(selectedSong.id)} className="p-2 text-gray-400 hover:text-red-500"><Trash2 size={18} /></button>
                                            </div>
                                        </div>
                                        <h2 className="text-2xl font-bold mb-1">{selectedSong?.title}</h2>
                                        <div className="text-sm text-gray-500 mb-6">{selectedSong?.artist}</div>
                                        
                                        <div className="flex-1 overflow-y-auto pr-2 space-y-3">
                                            {selectedSong?.lyrics.split('\n\n').map((stanza, i) => (
                                                <div key={i} className="group p-4 bg-gray-800 border border-gray-700 rounded-lg hover:border-blue-500 transition-all flex justify-between items-center">
                                                    <pre className="font-sans text-sm text-gray-300 whitespace-pre-wrap">{stanza}</pre>
                                                    <div className="flex flex-col space-y-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button onClick={() => setLiveContent({ type: 'song', text: stanza, title: selectedSong.title })} className="p-2 bg-green-600 hover:bg-green-500 rounded text-white shadow"><Monitor size={16} /></button>
                                                        <button onClick={() => addToProgram({ type: 'song', text: stanza, title: selectedSong.title })} className="p-2 bg-gray-700 hover:bg-gray-600 rounded text-white shadow"><Plus size={16} /></button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* CUSTOM SLIDE VIEW */}
                        {activeTab === 'custom' && (
                            <div className="max-w-2xl mx-auto w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-2">Custom Slide Content</label>
                                    <textarea value={customText} onChange={(e) => setCustomText(e.target.value)} placeholder="Type announcement here..." className="w-full h-64 bg-gray-800 border border-gray-700 rounded-lg text-white p-4 text-lg outline-none focus:border-blue-500" />
                                </div>
                                <div className="flex justify-end space-x-3">
                                    <button onClick={() => addToProgram({ type: 'custom', text: customText })} className="flex items-center px-6 py-3 bg-gray-700 text-white rounded-lg hover:bg-gray-600">
                                        <Plus size={18} className="mr-2" /> Add to Program
                                    </button>
                                    <button onClick={() => setLiveContent({ type: 'custom', text: customText })} className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-500 shadow-lg">
                                        <Monitor size={18} className="mr-2" /> Project Now
                                    </button>
                                </div>
                            </div>
                        )}

                        {/* PROGRAM VIEW */}
                        {activeTab === 'program' && (
                            <div className="max-w-3xl mx-auto w-full h-full flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-300">
                                <h2 className="text-xl font-bold mb-4 flex items-center"><ListVideo className="mr-2 text-blue-500"/> Presentation Program</h2>
                                {program.length === 0 ? (
                                    <div className="flex-1 border-2 border-dashed border-gray-800 rounded-xl flex items-center justify-center text-gray-600 flex-col">
                                        <ListVideo size={48} className="mb-2 opacity-50" />
                                        <p>The program is empty.</p>
                                        <p className="text-sm">Add items from Bible, Song, or Custom tabs.</p>
                                    </div>
                                ) : (
                                    <div className="flex-1 overflow-y-auto space-y-2 pr-2">
                                        {program.map((item, idx) => (
                                            <div key={item.id} className={`p-4 rounded-lg border border-gray-700 flex items-center justify-between transition-colors ${liveContent?.text === item.content.text ? 'bg-blue-900/20 border-blue-500' : 'bg-gray-800 hover:bg-gray-750'}`}>
                                                <div className="flex items-center space-x-4 overflow-hidden">
                                                    <div className="w-8 h-8 rounded-full bg-gray-900 flex items-center justify-center text-xs font-bold text-gray-500">{idx + 1}</div>
                                                    <div className="truncate">
                                                        <div className="font-bold truncate">{item.note}</div>
                                                        <div className="text-sm text-gray-400 truncate max-w-md">{item.content.text.substring(0, 60)}...</div>
                                                    </div>
                                                </div>
                                                <div className="flex space-x-2 shrink-0">
                                                    <button onClick={() => setLiveContent(item.content)} className="p-2 bg-green-600 hover:bg-green-500 rounded text-white shadow"><Play size={16} /></button>
                                                    <button onClick={() => removeFromProgram(item.id)} className="p-2 text-gray-500 hover:text-red-500"><Trash2 size={16} /></button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* SETTINGS VIEW */}
                        {activeTab === 'settings' && (
                            <div className="max-w-2xl mx-auto w-full space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
                                {/* Theme Upload */}
                                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                                    <h3 className="text-lg font-bold mb-4 flex items-center"><ImageIcon className="mr-2 text-purple-500"/> Projector Theme</h3>
                                    <p className="text-sm text-gray-400 mb-4">Upload an image (JPEG, PNG, GIF) to set as the background for the projector.</p>
                                    <div className="flex items-center space-x-4">
                                        {bgImage && <img src={bgImage} alt="Preview" className="w-24 h-16 object-cover rounded border border-gray-600" />}
                                        <label className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded cursor-pointer transition-colors">
                                            Choose Image
                                            <input type="file" accept="image/*" className="hidden" onChange={handleThemeUpload} />
                                        </label>
                                        {bgImage && <button onClick={() => { setBgImage(null); setBgImageFile(null); }} className="text-red-400 hover:text-red-300 text-sm underline">Remove Theme</button>}
                                    </div>
                                </div>

                                {/* Local Bible Management */}
                                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                                    <h3 className="text-lg font-bold mb-4 flex items-center"><Database className="mr-2 text-yellow-500"/> Local Bibles</h3>
                                    
                                    {/* Import */}
                                    <div className="mb-6 p-4 border-2 border-dashed border-gray-600 rounded-lg hover:border-blue-500 transition-colors cursor-pointer relative group">
                                        <input type="file" accept=".xml" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={handleImportBible} />
                                        <div className="flex flex-col items-center justify-center text-gray-400 group-hover:text-blue-400">
                                            <FolderInput size={32} className="mb-2" />
                                            <span className="font-medium">Import Zefania XML Bible</span>
                                        </div>
                                    </div>

                                    {/* List */}
                                    {localBibles.length > 0 ? (
                                        <ul className="space-y-2">
                                            {localBibles.map(b => (
                                                <li key={b.id} className="flex justify-between items-center p-3 bg-gray-900 rounded border border-gray-700">
                                                    <span>{b.name}</span>
                                                    <button onClick={async () => {
                                                        if(confirm(`Delete ${b.name}?`)) {
                                                            await deleteLocalBible(b.id);
                                                            setLocalBibles(prev => prev.filter(x => x.id !== b.id));
                                                        }
                                                    }} className="text-red-500 hover:text-red-400 p-1"><Trash2 size={16}/></button>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="text-sm text-gray-500 text-center">No local bibles imported.</p>
                                    )}
                                </div>
                            </div>
                        )}

                    </div>

                    {/* Live Preview Side Panel */}
                    <div className="w-80 bg-black border-l border-gray-800 flex flex-col shrink-0 z-10">
                        <div className="p-3 border-b border-gray-800 bg-gray-900 flex justify-between items-center">
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center">
                                <div className={`w-2 h-2 rounded-full mr-2 ${liveContent ? 'bg-red-500 animate-pulse' : 'bg-gray-600'}`}></div>
                                Live Preview
                            </h3>
                        </div>
                        <div className="flex-1 p-4 flex items-center justify-center bg-gray-950 relative overflow-hidden">
                            <div 
                                className="aspect-video w-full rounded shadow-lg overflow-hidden relative flex flex-col items-center justify-center p-2 text-center select-none"
                                style={{ 
                                    backgroundImage: bgImage ? `url(${bgImage})` : 'none',
                                    backgroundSize: 'cover',
                                    backgroundColor: bgImage ? 'transparent' : 'black',
                                    color: 'white'
                                }}
                            >
                                {bgImage && <div className="absolute inset-0 bg-black/40"></div>}
                                {liveContent ? (
                                    <div className="relative z-10 w-full h-full flex flex-col items-center justify-center">
                                        <div style={{ fontSize: 'clamp(8px, 1.5vw, 12px)', whiteSpace: 'pre-wrap', fontWeight: 'bold' }}>{liveContent.text}</div>
                                        {liveContent.type === 'bible' && (
                                            <div className="mt-2 text-[8px] opacity-75 border-t border-white/50 pt-1 uppercase tracking-widest">{liveContent.reference}</div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="relative z-10 text-gray-600 text-xs font-mono">OFF AIR</div>
                                )}
                            </div>
                        </div>
                        <div className="p-4 bg-gray-900 border-t border-gray-800">
                            <h4 className="text-xs font-semibold text-gray-500 mb-2 uppercase">Next in Program</h4>
                            {program.length > 0 ? (
                                <div className="bg-gray-800 p-3 rounded border border-gray-700 cursor-pointer hover:bg-gray-700 transition-colors" onClick={() => setLiveContent(program[0].content)}>
                                    <div className="text-xs font-bold text-blue-400 mb-1">UP NEXT</div>
                                    <div className="text-sm truncate">{program[0].note}</div>
                                </div>
                            ) : (
                                <div className="text-xs text-gray-600 italic">Program is empty</div>
                            )}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}

export default App;