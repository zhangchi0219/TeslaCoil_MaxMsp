/**
 * science-panel.js — Educational content panel (tabs + toggle)
 */

class SciencePanel {
  constructor() {
    this.panel = document.getElementById('science-panel');
    this.toggleBtn = document.getElementById('science-toggle-btn');
    this.header = document.getElementById('science-panel-header');

    // Tab switching
    document.querySelectorAll('.science-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tab;
        document.querySelectorAll('.science-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.science-section').forEach(s => s.classList.remove('active'));
        tab.classList.add('active');
        const section = document.getElementById('science-' + target);
        if (section) section.classList.add('active');
      });
    });

    // Collapse/expand via header click
    if (this.header) {
      this.header.addEventListener('click', () => this.toggle());
    }

    // Toggle button (shows when collapsed)
    if (this.toggleBtn) {
      this.toggleBtn.addEventListener('click', () => this.toggle());
    }
  }

  toggle() {
    if (this.panel) {
      this.panel.classList.toggle('collapsed');
    }
  }
}
