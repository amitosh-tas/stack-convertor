import React, { useEffect, useMemo, useRef } from 'react';
import { ChevronRight, MousePointer2, SlidersHorizontal, Type } from 'lucide-react';
import { getAncestors } from './elements.js';
import ElementActions from './ElementActions.jsx';

export default function PropertyInspector({ selection, tree, onSelect, onChange, onBlur, actions, onAction }) {
  const selectionId = selection?.id;
  const ancestors = useMemo(() => getAncestors(tree, selectionId), [tree, selectionId]);
  const breadcrumb = useRef(null);

  useEffect(() => {
    if (breadcrumb.current) breadcrumb.current.scrollLeft = breadcrumb.current.scrollWidth;
  }, [ancestors]);

  return (
    <aside className="editor-inspector" aria-label="Property inspector">
      <div className="inspector-header">
        <h2 className="editor-panel-heading"><SlidersHorizontal aria-hidden="true"/> Properties</h2>
        <ElementActions actions={actions} onAction={onAction}/>
      </div>
      {selection ? (
        <>
          <section className="inspector-section">
            <nav className="inspector-breadcrumb" aria-label="Element ancestry" ref={breadcrumb}>
              {ancestors.map((node, index) => (
                <React.Fragment key={node.id}>
                  {index > 0 && <ChevronRight aria-hidden="true"/>}
                  {node.id === selectionId
                    ? <code aria-current="true" title={node.name}>{node.tag}</code>
                    : <button title={node.name} aria-label={'Select parent ' + node.name} onClick={() => onSelect(node.id)}>{node.tag}</button>}
                </React.Fragment>
              ))}
            </nav>
            <h3 className="inspector-element-name">{selection.name} <code>&lt;{selection.tag}&gt;</code></h3>
            {selection.attributes.length > 0 && (
              <dl className="inspector-attributes">
                {selection.attributes.map(([name, value]) => (
                  <React.Fragment key={name}><dt>{name}</dt><dd>{value || '—'}</dd></React.Fragment>
                ))}
              </dl>
            )}
          </section>
          <section className="inspector-section" aria-labelledby="inspector-content">
            <h3 id="inspector-content"><Type aria-hidden="true"/> Content</h3>
            {selection.text === null
              ? <p className="inspector-hint">No editable text on this element.</p>
              : <label>Text<textarea rows="6" value={selection.text} onChange={event => onChange(event.target.value)} onBlur={onBlur}/></label>}
          </section>
        </>
      ) : (
        <div className="editor-empty">
          <MousePointer2 aria-hidden="true"/>
          <strong>No element selected</strong>
          <p>Select an element on the canvas or in Layers. Double-click text to edit it directly.</p>
        </div>
      )}
    </aside>
  );
}
