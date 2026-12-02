import React from 'react';
import { MousePointer2, SlidersHorizontal, Type } from 'lucide-react';

export default function PropertyInspector({ text, onChange }) {
  return (
    <aside className="editor-inspector" aria-label="Property inspector">
      <h2 className="editor-panel-heading"><SlidersHorizontal aria-hidden="true"/> Properties</h2>
      {text === null ? (
        <div className="editor-empty">
          <MousePointer2 aria-hidden="true"/>
          <strong>No element selected</strong>
          <p>Double-click text on the canvas to edit it here.</p>
        </div>
      ) : (
        <section className="inspector-section" aria-labelledby="inspector-content">
          <h3 id="inspector-content"><Type aria-hidden="true"/> Content</h3>
          <label>Text<textarea rows="6" value={text} onChange={event => onChange(event.target.value)}/></label>
        </section>
      )}
    </aside>
  );
}
