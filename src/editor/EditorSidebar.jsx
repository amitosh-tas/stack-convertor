import React, { useState } from 'react';
import { ArrowUpRight, ChevronDown, Columns2, FileCode2, Grip, Image, MousePointer2, Plus, Search, Settings2, Type, X } from 'lucide-react';

const blocks = [
  ['Hero', 'hero', MousePointer2],
  ['Heading', 'heading', Type],
  ['Text', 'text', FileCode2],
  ['Image', 'image', Image],
  ['Features', 'features', Columns2],
  ['Call to action', 'cta', ArrowUpRight],
];

function TextSettings({ text, onChange }) {
  return (
    <div className="fields">
      {text === null ? <p>Double-click text on the page to edit it.</p> : (
        <>
          <div className="field-heading"><Settings2/><b>EDIT SELECTED TEXT</b></div>
          <label>TEXT<textarea rows="6" value={text} onChange={event => onChange(event.target.value)}/></label>
          <p className="edit-tip">Your change is applied directly to the captured page and included in the React ZIP.</p>
        </>
      )}
    </div>
  );
}

export default function EditorSidebar({
  visible, onClose, tab, onTabChange, pages, pageIndex, onSelectPage, onAddBlock, selectedText, onEditText,
}) {
  const [filter, setFilter] = useState('');
  if (!visible) return null;

  return (
    <aside className="left">
      <div className="panel-title">
        <div><small>YOUR WORKSPACE</small><h2>Elements</h2></div>
        <button className="icon" onClick={onClose}><X/></button>
      </div>
      <div className="tabs">
        <button className={tab === 'blocks' ? 'on' : ''} onClick={() => onTabChange('blocks')}>Blocks</button>
        <button className={tab === 'settings' ? 'on' : ''} onClick={() => onTabChange('settings')}>Settings</button>
      </div>
      {tab === 'settings' ? <TextSettings text={selectedText} onChange={onEditText}/> : (
        <>
          <label className="search">
            <Search/>
            <input placeholder="Find an element…" value={filter} onChange={event => setFilter(event.target.value)}/>
          </label>
          <div className="group">BUILD YOUR PAGE <ChevronDown/></div>
          <div className="tiles">
            {blocks.filter(([name]) => name.toLowerCase().includes(filter.toLowerCase())).map(([name, type, Icon]) => (
              <button key={type} draggable onDragStart={event => event.dataTransfer.setData('type', type)} onClick={() => onAddBlock(type)}>
                <Icon/>{name}<Plus/>
              </button>
            ))}
          </div>
          <p className="drag-hint"><Grip/> Drag a block onto your page</p>
          <div className="group pages-title">YOUR PAGES <span>{pages.length}</span></div>
          <div className="pages">
            {pages.map((page, index) => (
              <button key={page.url} className={index === pageIndex ? 'selected-page' : ''} onClick={() => onSelectPage(index)}>
                <FileCode2/>{page.title || new URL(page.url).pathname}<ArrowUpRight/>
              </button>
            ))}
          </div>
          <div className="panel-bottom">
            <span><i/> SOURCE CAPTURED</span>
            <small>
              {pages.length >= 12 ? '12-page crawl limit reached · ' : 'Site crawl complete · '}
              {pages.length} {pages.length === 1 ? 'page' : 'pages'} captured
            </small>
          </div>
        </>
      )}
    </aside>
  );
}
