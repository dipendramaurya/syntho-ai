import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { useAuth } from '../context/AuthContext';

export default function LandingPage() {
  return (
    <div className="hero">
      <section className="hero-panel">
        <div>
          <p className="muted">AI-powered content studio</p>
          <h1>Create striking content in seconds with SynthoAI.</h1>
          <p>Generate marketing copy, blog ideas, landing-page content, and product descriptions with a smooth, premium experience built for creators and founders.</p>
          <div className="hero-actions">
            <Link to="/register" className="btn btn-primary">Start for free</Link>
            <Link to="/pricing" className="btn btn-secondary">View plans</Link>
          </div>
        </div>
        <div className="card">
          <h3>Why teams love it</h3>
          <div className="feature-grid">
            <div className="list-item">
              <h4>Fast generation</h4>
              <p>Launch campaigns in minutes</p>
            </div>
            <div className="list-item">
              <h4>Smart prompts</h4>
              <p>Get polished outputs every time</p>
            </div>
            <div className="list-item">
              <h4>Usage insights</h4>
              <p>Track tokens and performance</p>
            </div>
          </div>
        </div>
      </section>

      <section className="stats-grid">
        <div className="card">
          <h3>1M+</h3>
          <p className="muted">content pieces generated</p>
        </div>
        <div className="card">
          <h3>4.9/5</h3>
          <p className="muted">creator satisfaction</p>
        </div>
        <div className="card">
          <h3>24/7</h3>
          <p className="muted">always-on AI assistance</p>
        </div>
      </section>
    </div>
  );
}
