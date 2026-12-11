import { Component } from 'react';
import { TriangleAlert } from 'lucide-react';
import zh from '../i18n/zh.js';
import en from '../i18n/en.js';
import { store } from '../utils/storage.js';

export default class ErrorBoundary extends Component {
  state = { err: null };

  static getDerivedStateFromError(err) {
    return { err };
  }

  render() {
    if (!this.state.err) return this.props.children;
    const d = (store.get('wei.settings', {}) || {}).lang === 'en' ? en : zh;
    return (
      <div className="page page--bare state" style={{ minHeight: '100dvh', justifyContent: 'center' }}>
        <span className="state__icon">
          <TriangleAlert size={28} />
        </span>
        <h3>{d['boundary.title']}</h3>
        <p>{d['boundary.body']}</p>
        <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>
          <span className="btn__label">{d['boundary.reload']}</span>
        </button>
      </div>
    );
  }
}
