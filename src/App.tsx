import React, { useState, useEffect, useRef } from 'react';
import { GraduationCap, Plus, Trash2, Play, Pause, Headphones, BookOpen } from 'lucide-react';
import { db } from './firebase'; 
import { collection, addDoc, onSnapshot, query, deleteDoc, doc, orderBy } from 'firebase/firestore';

export default function App() {
  const [books, setBooks] = useState([]);
  const [playingId, setPlayingId] = useState(null);
  const audioRef = useRef(new Audio());
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const COLORS = {
    bg: '#fdf8f1',     // Fondo papel antiguo
    header: '#5d4037', // Café oscuro (madera)
    card: '#ffffff',   // Blanco para las tarjetas
    accent: '#8d6e63', // Café medio para botones
    text: '#3e2723'    // Texto café oscuro
  };

  // Cargar audios desde Firebase
  useEffect(() => {
    const q = query(collection(db, "libros"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setBooks(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (error) => console.error("Error en Firebase:", error));
    
    return () => unsubscribe();
  }, []);

  // Controladores de eventos de audio (Barra de progreso y fin)
  useEffect(() => {
    const audio = audioRef.current;
    const updateProgress = () => setCurrentTime(audio.currentTime);
    const updateDuration = () => setDuration(audio.duration);
    const onEnded = () => { setPlayingId(null); setCurrentTime(0); };

    audio.addEventListener('timeupdate', updateProgress);
    audio.addEventListener('loadedmetadata', updateDuration);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('timeupdate', updateProgress);
      audio.removeEventListener('loadedmetadata', updateDuration);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  const toggleAudio = (url, id) => {
    const audio = audioRef.current;
    if (playingId === id) {
      audio.pause();
      setPlayingId(null);
    } else {
      if (audio.src !== url) {
        audio.src = url;
        audio.load();
      }
      audio.play()
        .then(() => setPlayingId(id))
        .catch(() => alert("Error: El audio no se pudo cargar. Revisa que el link de Dropbox sea correcto."));
    }
  };

  const addBook = async () => {
    const title = prompt("Título de la lección:");
    if (!title) return;
    const desc = prompt("Descripción (ej. Unidad 1, Resumen):");
    let url = prompt("Enlace de Dropbox:");
    if (!url) return;

    // Convertidor automático de links de Dropbox
    if (url.includes('dropbox.com')) {
      url = url.replace('?dl=0', '?dl=1').replace('&dl=0', '&dl=1');
    }

    try {
      await addDoc(collection(db, "libros"), {
        title,
        desc: desc || "Sin descripción",
        audioUrl: url,
        createdAt: Date.now()
      });
    } catch (e) {
      alert("Error al guardar en la nube.");
    }
  };

  const deleteBook = async (id) => {
    if (window.confirm("¿Seguro que quieres borrar este audio?")) {
      await deleteDoc(doc(db, "libros", id));
      if (playingId === id) {
        audioRef.current.pause();
        setPlayingId(null);
      }
    }
  };

  const formatTime = (t) => {
    if (isNaN(t)) return "00:00";
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: COLORS.bg, fontFamily: 'system-ui, sans-serif', color: COLORS.text }}>
      {/* Header Estilo Academia */}
      <nav style={{ backgroundColor: COLORS.header, color: '#f5f5f5', padding: '20px', textAlign: 'center', boxShadow: '0 4px 12px rgba(0,0,0,0.2)' }}>
        <h1 style={{ margin: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '12px', fontSize: '1.5rem' }}>
          <GraduationCap size={32} /> EduAudio Pro
        </h1>
      </nav>

      {/* Lista de Audios */}
      <main style={{ padding: '20px', maxWidth: '480px', margin: '0 auto', paddingBottom: '150px' }}>
        {books.length === 0 && (
          <div style={{ textAlign: 'center', marginTop: '50px', opacity: 0.5 }}>
            <BookOpen size={48} style={{ margin: '0 auto' }} />
            <p>No hay lecciones aún. Pulsa el botón +</p>
          </div>
        )}

        {books.map(book => (
          <div key={book.id} style={{ backgroundColor: COLORS.card, padding: '20px', borderRadius: '16px', marginBottom: '16px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', borderLeft: `6px solid ${COLORS.header}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h3 style={{ margin: 0, color: COLORS.header, fontSize: '1.2rem' }}>{book.title}</h3>
                <p style={{ margin: '6px 0', fontSize: '0.9rem', color: '#795548' }}>{book.desc}</p>
              </div>
              <button onClick={() => deleteBook(book.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '5px' }}>
                <Trash2 size={18} color="#d7ccc8" />
              </button>
            </div>
            
            <button 
              onClick={() => toggleAudio(book.audioUrl, book.id)}
              style={{ width: '100%', marginTop: '15px', padding: '12px', borderRadius: '12px', border: 'none', backgroundColor: playingId === book.id ? '#efebe9' : COLORS.accent, color: playingId === book.id ? COLORS.header : 'white', fontWeight: 'bold', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', cursor: 'pointer', transition: 'all 0.2s' }}
            >
              {playingId === book.id ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
              {playingId === book.id ? 'PAUSAR' : 'REPRODUCIR LECCIÓN'}
            </button>
          </div>
        ))}
      </main>

      {/* Reproductor Flotante con Memoria/Progreso */}
      {playingId && (
        <div style={{ position: 'fixed', bottom: 0, width: '100%', backgroundColor: 'white', padding: '25px', borderTop: `5px solid ${COLORS.header}`, boxShadow: '0 -10px 25px rgba(0,0,0,0.1)', zIndex: 100 }}>
          <div style={{ maxWidth: '480px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '0.9rem', fontWeight: 'bold', color: COLORS.header }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><Headphones size={16}/> {books.find(b => b.id === playingId)?.title}</span>
              <span>{formatTime(currentTime)} / {formatTime(duration)}</span>
            </div>
            <input 
              type="range" 
              min="0" 
              max={duration || 0} 
              value={currentTime} 
              onChange={(e) => audioRef.current.currentTime = Number(e.target.value)} 
              style={{ width: '100%', accentColor: COLORS.header, height: '8px', cursor: 'pointer' }} 
            />
          </div>
        </div>
      )}

      {/* Botón Flotante para Añadir */}
      <button onClick={addBook} style={{ position: 'fixed', bottom: playingId ? '150px' : '40px', right: '30px', width: '70px', height: '70px', borderRadius: '50%', backgroundColor: COLORS.header, color: 'white', border: 'none', boxShadow: '0 8px 20px rgba(0,0,0,0.3)', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', transition: 'transform 0.2s' }}>
        <Plus size={40} />
      </button>
    </div>
  );
}
