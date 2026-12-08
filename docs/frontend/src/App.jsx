import { useState } from 'react';
import CatalogTab from './components/CatalogTab';
import ComenziTab from './components/ComenziTab';
import RapoarteTab from './components/RapoarteTab';
import './App.css';

export default function App() {
  const [tabActiv, setTabActiv] = useState('catalog');
  const [exemplarPreselectat, setExemplarPreselectat] = useState(null);

  function handleMergiLaComanda(exemplar) {
    setExemplarPreselectat(exemplar);
    setTabActiv('comenzi');
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div>
          <h1>Magazin Muzică Fizică & Audio Hi-Fi</h1>
          <p className="subtitle">PostgreSQL • Node.js (DAO / MVC) • React</p>
        </div>
        <nav className="nav-tabs">
          <button className={tabActiv === 'catalog' ? 'active' : ''} onClick={() => setTabActiv('catalog')}>
            Catalog & Detalii
          </button>
          <button className={tabActiv === 'comenzi' ? 'active' : ''} onClick={() => setTabActiv('comenzi')}>
            Comenzi (Tranzacție)
          </button>
          <button className={tabActiv === 'rapoarte' ? 'active' : ''} onClick={() => setTabActiv('rapoarte')}>
            Rapoarte SQL Avansate
          </button>
        </nav>
      </header>

      <main className="app-main">
        {tabActiv === 'catalog' && (
          <CatalogTab onSelectExemplarPentruComanda={handleMergiLaComanda} />
        )}
        {tabActiv === 'comenzi' && (
          <ComenziTab exemplarPreselectat={exemplarPreselectat} />
        )}
        {tabActiv === 'rapoarte' && <RapoarteTab />}
      </main>
    </div>
  );
}