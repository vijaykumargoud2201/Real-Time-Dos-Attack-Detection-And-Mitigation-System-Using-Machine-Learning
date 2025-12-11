import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  // Recommended: Wrap App in StrictMode to catch potential issues during development
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
