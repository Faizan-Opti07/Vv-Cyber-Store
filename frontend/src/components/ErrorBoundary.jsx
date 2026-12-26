import { Component } from 'react';

// The real crash screen. If a component throws, shoppers get this instead of a blank page.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Store crashed:', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="crash is-real" role="alert">
        <div className="crash-inner">
          <div className="crash-main">
            <p className="crash-code">THIS ONE IS REAL</p>
            <h1 className="crash-title" data-text="WE TRIPPED">WE TRIPPED</h1>
            <pre className="crash-log">{String(error.message || error)}</pre>
            <p className="crash-note">Not a prank this time: the page hit an error. Your bag is saved in this browser, so reloading is safe.</p>
            <div className="crash-actions">
              <button type="button" className="crash-btn" onClick={() => window.location.reload()}>Reload the store</button>
            </div>
          </div>
        </div>
      </div>
    );
  }
}
