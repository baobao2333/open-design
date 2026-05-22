export const MANUAL_EDIT_DISCOVERY_SELECTOR = 'main, nav, section, article, header, footer, div, h1, h2, h3, p, a, button, img, strong, span';
export const MANUAL_EDIT_SOURCE_PATH_ATTR = 'data-od-source-path';
export const MANUAL_EDIT_HOST_NODE_SELECTOR = [
  '[data-od-sandbox-shim]',
  '[data-od-deck-bridge]',
  '[data-od-comment-bridge]',
  '[data-od-edit-bridge]',
  '[data-od-edit-marquee]',
  '[data-od-edit-measure]',
  '[data-od-edit-snap-guide]',
  '[data-od-edit-layer-menu]',
  '[data-od-edit-selection-badge]',
  '[data-od-comment-bridge-style]',
  '[data-od-edit-bridge-style]',
  '[data-od-deck-fix]',
].join(',');

export function manualEditDomPathForElement(el: Element): string {
  const parts: number[] = [];
  let node: Element | null = el;
  while (node && node !== node.ownerDocument.body) {
    const parentEl: Element | null = node.parentElement;
    if (!parentEl) break;
    const children = Array.from(parentEl.children).filter((child) => !isManualEditHostNode(child));
    parts.unshift(children.indexOf(node));
    node = parentEl;
  }
  return parts.length ? `path-${parts.join('-')}` : '';
}

export function isManualEditHostNode(el: Element): boolean {
  return el.matches(MANUAL_EDIT_HOST_NODE_SELECTOR);
}

export function manualEditStableIdForElement(el: Element): string {
  const explicit = el.getAttribute('data-od-id');
  if (explicit) return explicit;
  const htmlId = el.getAttribute('id');
  if (htmlId) return htmlId;
  const generated = el.getAttribute(MANUAL_EDIT_SOURCE_PATH_ATTR) || el.getAttribute('data-od-runtime-id') || manualEditDomPathForElement(el);
  if (generated) el.setAttribute('data-od-runtime-id', generated);
  return generated || 'unknown';
}

export function isMeaningfulManualEditElement(el: Element, rect: Pick<DOMRect, 'width' | 'height'>): boolean {
  return isSourceMappableManualEditElement(el) && el.matches(MANUAL_EDIT_DISCOVERY_SELECTOR) && rect.width >= 4 && rect.height >= 4;
}

export function isSourceMappableManualEditElement(el: Element): boolean {
  return el.hasAttribute('data-od-id') || el.hasAttribute('id') || el.hasAttribute(MANUAL_EDIT_SOURCE_PATH_ATTR);
}

export function buildManualEditBridge(enabled: boolean): string {
  return `<script data-od-edit-bridge>(function(){
  var enabled = ${JSON.stringify(enabled)};
  var selectedId = null;
  var selectedIds = [];
  var ignoreHostSelectionUntil = 0;
  var dragState = null;
  var marqueeState = null;
  var measureHoverTarget = null;
  var nudgeSaveTimer = null;
  var pendingNudgeChanges = null;
  var copiedElementId = null;
  var copiedStyles = null;
  var layerMenuSearchText = '';
  var layerMenuSearchTimer = null;
  var layerMenuHintTimer = null;
  var selectionBadgePrefix = '';
  var selectionBadgeOverride = null;
  var selectionBadgeTimer = null;
  var suppressNextClick = false;
  var discoverySelector = ${JSON.stringify(MANUAL_EDIT_DISCOVERY_SELECTOR)};
  var hostNodeSelector = ${JSON.stringify(MANUAL_EDIT_HOST_NODE_SELECTOR)};
  var sourcePathAttr = ${JSON.stringify(MANUAL_EDIT_SOURCE_PATH_ATTR)};
  var styleProps = ['fontFamily','fontSize','fontWeight','color','textAlign','lineHeight','letterSpacing','width','height','minHeight','gap','flexDirection','justifyContent','alignItems','backgroundColor','opacity','padding','paddingTop','paddingRight','paddingBottom','paddingLeft','margin','marginTop','marginRight','marginBottom','marginLeft','transform','border','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderStyle','borderColor','borderRadius'];
  var copyStyleProps = ['fontSize','fontWeight','color','textAlign','lineHeight','letterSpacing','backgroundColor','opacity','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderStyle','borderColor','borderRadius'];
  function isHostNode(el){
    return !!(el && el.matches && el.matches(hostNodeSelector));
  }
  function domPath(el){
    var parts = [];
    var node = el;
    while (node && node !== document.body) {
      var parent = node.parentElement;
      if (!parent) break;
      var children = Array.prototype.slice.call(parent.children).filter(function(child){ return !isHostNode(child); });
      parts.unshift(children.indexOf(node));
      node = parent;
    }
    return parts.length ? 'path-' + parts.join('-') : '';
  }
  function stableId(el){
    var explicit = el.getAttribute('data-od-id');
    if (explicit) return explicit;
    var htmlId = el.getAttribute('id');
    if (htmlId) return htmlId;
    var generated = el.getAttribute(sourcePathAttr) || el.getAttribute('data-od-runtime-id') || domPath(el);
    if (generated) el.setAttribute('data-od-runtime-id', generated);
    return generated || 'unknown';
  }
  function isSourceMappable(el){
    return !!(el && el.hasAttribute && (el.hasAttribute('data-od-id') || el.hasAttribute('id') || el.hasAttribute(sourcePathAttr)));
  }
  function isDiscoveryTarget(el){
    return !!(el && el.matches && el.matches(discoverySelector));
  }
  function isPrimaryTarget(el){
    if (!el || !el.hasAttribute) return false;
    if (el.hasAttribute('data-od-id') || el.hasAttribute('id') || el.hasAttribute('data-od-edit')) return true;
    var tag = el.tagName ? el.tagName.toLowerCase() : '';
    return tag === 'a' || tag === 'button';
  }
  function inferKind(el){
    var explicit = el.getAttribute('data-od-edit');
    if (explicit) return explicit;
    var tag = el.tagName ? el.tagName.toLowerCase() : '';
    if (tag === 'a') return 'link';
    if (tag === 'img') return 'image';
    if (['section','main','nav','div','article','header','footer'].indexOf(tag) >= 0) return 'container';
    return 'text';
  }
  function labelFor(el, id, kind){
    var explicit = el.getAttribute('data-od-label');
    if (explicit) return explicit;
    var tag = el.tagName ? el.tagName.toLowerCase() : 'element';
    var text = (el.textContent || '').replace(/\\s+/g, ' ').trim();
    if (text) return text.slice(0, 42);
    if (kind === 'image') return el.getAttribute('alt') || id;
    return tag + ' #' + id;
  }
  function attrsFor(el){
    var attrs = {};
    for (var i = 0; i < el.attributes.length; i++) {
      var attr = el.attributes[i];
      if (!attr || attr.name.indexOf('data-od-runtime') === 0 || attr.name === 'data-od-edit-selected' || attr.name === 'data-od-edit-layer-preview') continue;
      attrs[attr.name] = attr.value;
    }
    return attrs;
  }
  function stylesFor(el){
    var computed = window.getComputedStyle(el);
    var styles = {};
    styleProps.forEach(function(prop){ styles[prop] = el.style[prop] || computed[prop] || ''; });
    return styles;
  }
  function isLayoutContainer(el){
    var display = window.getComputedStyle(el).display || '';
    return display.indexOf('flex') >= 0 || display.indexOf('grid') >= 0;
  }
  function targetFrom(el, includeOuterHtml){
    var rect = el.getBoundingClientRect();
    var kind = inferKind(el);
    var id = stableId(el);
    var fields = {};
    if (kind === 'link') {
      fields.text = (el.textContent || '').trim();
      fields.href = el.getAttribute('href') || '';
    } else if (kind === 'image') {
      fields.src = el.getAttribute('src') || '';
      fields.alt = el.getAttribute('alt') || '';
    } else {
      fields.text = (el.textContent || '').trim();
    }
    return {
      id: id,
      kind: kind,
      label: labelFor(el, id, kind),
      tagName: el.tagName ? el.tagName.toLowerCase() : 'element',
      className: typeof el.className === 'string' ? el.className : '',
      text: (el.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 180),
      rect: { x: Math.round(rect.x), y: Math.round(rect.y), width: Math.round(rect.width), height: Math.round(rect.height) },
      fields: fields,
      attributes: attrsFor(el),
      styles: stylesFor(el),
      isLayoutContainer: isLayoutContainer(el),
      outerHtml: includeOuterHtml ? (el.outerHTML || '').replace(/\\sdata-od-runtime-id="[^"]*"/g, '').replace(/\\sdata-od-source-path="[^"]*"/g, '').replace(/\\sdata-od-edit-selected="[^"]*"/g, '').replace(/\\sdata-od-edit-layer-preview="[^"]*"/g, '') : ''
    };
  }
  function allTargets(){
    var nodes = document.body ? document.body.querySelectorAll(discoverySelector) : [];
    var targets = [];
    for (var i = 0; i < nodes.length; i++) {
      var rect = nodes[i].getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) continue;
      if (!isSourceMappable(nodes[i])) continue;
      targets.push(targetFrom(nodes[i], false));
    }
    return targets;
  }
  function selectableSiblingTargets(el){
    if (!el || !el.parentElement) return [];
    var children = Array.prototype.slice.call(el.parentElement.children);
    var targets = [];
    for (var i = 0; i < children.length; i++) {
      var child = children[i];
      if (child === document.body || child === document.documentElement || !isSourceMappable(child) || !isDiscoveryTarget(child)) continue;
      var rect = child.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) continue;
      targets.push(child);
    }
    return targets;
  }
  function selectableChildTargets(el){
    if (!el) return [];
    var targets = [];
    var queue = Array.prototype.slice.call(el.children || []).map(function(child){ return { child: child, depth: 1 }; });
    var targetDepth = null;
    while (queue.length) {
      var item = queue.shift();
      var child = item.child;
      if (targetDepth !== null && item.depth > targetDepth) continue;
      if (!isSourceMappable(child) || !isDiscoveryTarget(child)) {
        var grandchildren = Array.prototype.slice.call(child.children || []);
        for (var i = 0; i < grandchildren.length; i++) queue.push({ child: grandchildren[i], depth: item.depth + 1 });
        continue;
      }
      var rect = child.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) {
        var nested = Array.prototype.slice.call(child.children || []);
        for (var j = 0; j < nested.length; j++) queue.push({ child: nested[j], depth: item.depth + 1 });
        continue;
      }
      targets.push(child);
      targetDepth = item.depth;
    }
    return targets;
  }
  function selectableParentTarget(el){
    var parent = el ? el.parentElement : null;
    while (parent && parent !== document.body && parent !== document.documentElement) {
      if (isSourceMappable(parent) && isDiscoveryTarget(parent)) {
        var rect = parent.getBoundingClientRect();
        if (rect.width >= 4 && rect.height >= 4) return parent;
      }
      parent = parent.parentElement;
    }
    return null;
  }
  function postSelectedTarget(el){
    var id = stableId(el);
    ignoreHostSelectionUntil = Date.now() + 2500;
    setSelectedTarget(id);
    window.parent.postMessage({ type: 'od-edit-select', target: targetFrom(el, true) }, '*');
  }
  function selectSiblingTarget(el, direction){
    var siblings = selectableSiblingTargets(el);
    if (siblings.length < 2) return false;
    var index = siblings.indexOf(el);
    if (index < 0) return false;
    var next = siblings[(index + direction + siblings.length) % siblings.length];
    postSelectedTarget(next);
    return true;
  }
  function selectChildTarget(el, point){
    var children = selectableChildTargets(el);
    if (!children.length) return false;
    var child = children[0];
    if (point) {
      for (var i = 0; i < children.length; i++) {
        var rect = children[i].getBoundingClientRect();
        if (point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom) {
          child = children[i];
          break;
        }
      }
    }
    postSelectedTarget(child);
    return true;
  }
  function selectChildTargets(el){
    var children = selectableChildTargets(el);
    if (!children.length) return false;
    setSelectedTargets(children);
    return true;
  }
  function selectParentTarget(el){
    var parent = selectableParentTarget(el);
    if (!parent) return false;
    postSelectedTarget(parent);
    return true;
  }
  function postTargets(){
    if (!enabled) return;
    window.parent.postMessage({ type: 'od-edit-targets', targets: allTargets() }, '*');
  }
  function clearSelectedOutlines(){
    var selected = document.querySelectorAll('[data-od-edit-selected]');
    for (var i = 0; i < selected.length; i++) selected[i].removeAttribute('data-od-edit-selected');
  }
  function syncSelectedOutlines(){
    clearSelectedOutlines();
    for (var i = 0; i < selectedIds.length; i++) {
      var el = findById(selectedIds[i]);
      if (el) el.setAttribute('data-od-edit-selected', 'true');
    }
    updateSelectionBadge();
  }
  function clearSelectedTarget(){
    selectedId = null;
    selectedIds = [];
    clearSelectedOutlines();
    removeSelectionBadgeEl();
    removeMeasureEl();
  }
  function setSelectedTarget(id){
    selectedId = id || null;
    selectedIds = selectedId ? [selectedId] : [];
    syncSelectedOutlines();
  }
  function setSelectedTargets(elements){
    selectedIds = elements.map(function(el){ return stableId(el); });
    selectedId = selectedIds[selectedIds.length - 1] || null;
    syncSelectedOutlines();
    if (selectedId) {
      var active = findById(selectedId);
      if (active) {
        ignoreHostSelectionUntil = Date.now() + 2500;
        window.parent.postMessage({ type: 'od-edit-select', target: targetFrom(active, true) }, '*');
      }
    } else {
      window.parent.postMessage({ type: 'od-edit-clear-selection' }, '*');
    }
  }
  function toggleSelectedTarget(el){
    ignoreHostSelectionUntil = Date.now() + 2500;
    var id = stableId(el);
    var index = selectedIds.indexOf(id);
    if (index >= 0) {
      selectedIds.splice(index, 1);
      selectedId = selectedIds.indexOf(selectedId) >= 0 ? selectedId : (selectedIds[selectedIds.length - 1] || null);
    } else {
      selectedIds.push(id);
      selectedId = id;
    }
    syncSelectedOutlines();
    return selectedId ? findById(selectedId) : null;
  }
  function closestTarget(event){
    var el = event.target;
    var fallback = null;
    while (el && el !== document.documentElement) {
      if (el !== document.body && el !== document.documentElement && isSourceMappable(el) && isDiscoveryTarget(el)) {
        if (isPrimaryTarget(el)) return el;
        if (!fallback) fallback = el;
      }
      el = el.parentElement;
    }
    return fallback;
  }
  function deepTarget(event){
    var nodes = document.elementsFromPoint ? document.elementsFromPoint(event.clientX, event.clientY) : [event.target];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || el === document.body || el === document.documentElement || isHostNode(el)) continue;
      if (!isSourceMappable(el) || !isDiscoveryTarget(el)) continue;
      var rect = el.getBoundingClientRect();
      if (rect.width >= 4 && rect.height >= 4) return el;
    }
    return closestTarget(event);
  }
  function layerMenuTargets(event){
    var nodes = document.elementsFromPoint ? document.elementsFromPoint(event.clientX, event.clientY) : [event.target];
    var seen = {};
    var targets = [];
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      while (el && el !== document.documentElement) {
        if (el !== document.body && !isHostNode(el) && isSourceMappable(el) && isDiscoveryTarget(el)) {
          var rect = el.getBoundingClientRect();
          var id = stableId(el);
          if (!seen[id] && rect.width >= 4 && rect.height >= 4) {
            seen[id] = true;
            targets.push(el);
          }
        }
        el = el.parentElement;
      }
    }
    return targets;
  }
  function removeLayerMenu(){
    var menu = document.querySelector('[data-od-edit-layer-menu]');
    if (menu && menu.parentElement) menu.parentElement.removeChild(menu);
    removeLayerPreview();
    layerMenuSearchText = '';
    if (layerMenuSearchTimer) {
      clearTimeout(layerMenuSearchTimer);
      layerMenuSearchTimer = null;
    }
    if (layerMenuHintTimer) {
      clearTimeout(layerMenuHintTimer);
      layerMenuHintTimer = null;
    }
  }
  function removeLayerPreview(){
    var previews = document.querySelectorAll('[data-od-edit-layer-preview]');
    for (var i = 0; i < previews.length; i++) previews[i].removeAttribute('data-od-edit-layer-preview');
  }
  function previewLayerTarget(el){
    removeLayerPreview();
    if (el) el.setAttribute('data-od-edit-layer-preview', 'true');
  }
  function updateLayerMenuHint(menu, row){
    if (layerMenuHintTimer) {
      clearTimeout(layerMenuHintTimer);
      layerMenuHintTimer = null;
    }
    var hint = menu.querySelector('[data-od-edit-layer-hint]');
    if (hint) {
      hint.removeAttribute('data-od-edit-layer-hint-mode');
      hint.textContent = row.getAttribute('data-od-edit-layer-path') || row.textContent || '';
    }
  }
  function flashLayerMenuHint(menu, row, text){
    if (layerMenuHintTimer) clearTimeout(layerMenuHintTimer);
    var hint = menu.querySelector('[data-od-edit-layer-hint]');
    if (!hint) return;
    hint.setAttribute('data-od-edit-layer-hint-mode', 'no-match');
    hint.textContent = text;
    layerMenuHintTimer = setTimeout(function(){
      layerMenuHintTimer = null;
      if (menu.isConnected) updateLayerMenuHint(menu, row);
    }, 700);
  }
  function updateLayerMenuSearchHint(menu, row){
    var hint = menu.querySelector('[data-od-edit-layer-hint]');
    if (!hint) return;
    var path = row ? (row.getAttribute('data-od-edit-layer-path') || row.textContent || '') : '';
    hint.setAttribute('data-od-edit-layer-hint-mode', row ? 'search' : 'no-match');
    hint.textContent = (row ? 'Search: ' : 'No match: ') + layerMenuSearchText + (path ? ' - ' + path : '');
  }
  function clearLayerMenuSearchMatches(menu){
    var rows = menu ? menu.querySelectorAll('[data-od-edit-layer-search-match]') : [];
    for (var i = 0; i < rows.length; i++) rows[i].removeAttribute('data-od-edit-layer-search-match');
  }
  function markLayerMenuSearchMatch(menu, row){
    clearLayerMenuSearchMatches(menu);
    if (row) row.setAttribute('data-od-edit-layer-search-match', 'true');
  }
  function activeLayerMenuRow(menu){
    var active = menu.contains(document.activeElement) ? document.activeElement : menu.querySelector('[data-od-edit-layer-selected="true"]');
    return active && active.tagName && active.tagName.toLowerCase() === 'button' ? active : null;
  }
  function updateLayerMenuSearch(menu, rows){
    if (layerMenuSearchTimer) clearTimeout(layerMenuSearchTimer);
    if (!layerMenuSearchText) {
      clearLayerMenuSearchMatches(menu);
      var active = activeLayerMenuRow(menu);
      if (active) updateLayerMenuHint(menu, active);
      return;
    }
    layerMenuSearchTimer = setTimeout(function(){
      layerMenuSearchText = '';
      if (menu.isConnected) {
        clearLayerMenuSearchMatches(menu);
        var active = activeLayerMenuRow(menu);
        if (active) updateLayerMenuHint(menu, active);
      }
    }, 700);
    var match = rows.find(function(row){
      return (row.getAttribute('data-od-edit-layer-search') || row.textContent || '').toLowerCase().indexOf(layerMenuSearchText) >= 0;
    });
    markLayerMenuSearchMatch(menu, match);
    if (match) match.focus({ preventScroll: true });
    updateLayerMenuSearchHint(menu, match);
  }
  function layerRelationLabel(target, isSelectedLayer){
    if (isSelectedLayer) return 'Current';
    var active = selectedId ? findById(selectedId) : null;
    if (active && active !== target) {
      if (active.contains(target)) return 'Child';
      if (target.contains(active)) return 'Parent';
    }
    return 'Layer';
  }
  function syncLayerMenuSelection(menu){
    var rows = menu.querySelectorAll('button[data-od-edit-layer-id]');
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      var rowId = row.getAttribute('data-od-edit-layer-id') || '';
      var isSelected = selectedIds.indexOf(rowId) >= 0;
      var name = row.querySelector('[data-od-edit-layer-name]');
      var relation = row.querySelector('[data-od-edit-layer-relation-label]');
      row.removeAttribute('data-od-edit-layer-range');
      row.removeAttribute('data-od-edit-layer-range-edge');
      if (isSelected) row.setAttribute('data-od-edit-layer-selected', 'true');
      else row.removeAttribute('data-od-edit-layer-selected');
      if (name) name.textContent = (isSelected ? '* ' : '') + (name.getAttribute('data-od-edit-layer-name-base') || name.textContent || '');
      if (relation) relation.textContent = row.getAttribute('data-od-edit-layer-relation') || '';
    }
  }
  function toggleLayerMenuRowSelection(menu, row){
    var rowId = row.getAttribute('data-od-edit-layer-id') || '';
    var wasSelected = selectedIds.indexOf(rowId) >= 0;
    var target = findById(rowId);
    if (!target) return false;
    var primary = toggleSelectedTarget(target);
    if (primary) window.parent.postMessage({ type: 'od-edit-select', target: targetFrom(primary, true) }, '*');
    else window.parent.postMessage({ type: 'od-edit-clear-selection' }, '*');
    syncLayerMenuSelection(menu);
    if (!selectedIds.length) {
      flashLayerMenuHint(menu, row, 'Nothing selected');
      row.focus({ preventScroll: true });
      return true;
    }
    flashSelectionBadge(wasSelected ? 'Removed: ' : 'Added: ');
    updateLayerMenuHint(menu, row);
    row.focus({ preventScroll: true });
    return true;
  }
  function selectLayerMenuRows(menu, rows, focusedRow){
    var elements = [];
    for (var i = 0; i < rows.length; i++) {
      var target = findById(rows[i].getAttribute('data-od-edit-layer-id') || '');
      if (target) elements.push(target);
    }
    if (!elements.length) return false;
    setSelectedTargets(elements);
    syncLayerMenuSelection(menu);
    flashSelectionBadge('Selection: ');
    if (focusedRow) {
      updateLayerMenuHint(menu, focusedRow);
      focusedRow.focus({ preventScroll: true });
    }
    return true;
  }
  function invertLayerMenuRows(menu, rows, focusedRow){
    var elements = [];
    for (var i = 0; i < rows.length; i++) {
      var rowId = rows[i].getAttribute('data-od-edit-layer-id') || '';
      var target = findById(rowId);
      if (target && selectedIds.indexOf(rowId) < 0) elements.push(target);
    }
    setSelectedTargets(elements);
    syncLayerMenuSelection(menu);
    if (!elements.length) {
      flashLayerMenuHint(menu, focusedRow || rows[0], 'Nothing selected');
    } else {
      flashSelectionBadge('Inverted: ');
      if (focusedRow) updateLayerMenuHint(menu, focusedRow);
    }
    if (focusedRow) focusedRow.focus({ preventScroll: true });
    return true;
  }
  function includeLayerMenuRow(menu, row){
    var target = findById(row.getAttribute('data-od-edit-layer-id') || '');
    if (!target) return false;
    var id = stableId(target);
    if (selectedIds.indexOf(id) < 0) selectedIds.push(id);
    selectedId = id;
    syncSelectedOutlines();
    window.parent.postMessage({ type: 'od-edit-select', target: targetFrom(target, true) }, '*');
    syncLayerMenuSelection(menu);
    flashSelectionBadge('Selection: ');
    updateLayerMenuHint(menu, row);
    row.focus({ preventScroll: true });
    return true;
  }
  function selectLayerMenuRange(menu, row){
    var rows = Array.prototype.slice.call(menu.querySelectorAll('button[data-od-edit-layer-id]'));
    var end = rows.indexOf(row);
    if (end < 0) return false;
    var anchor = rows.findIndex(function(item){ return (item.getAttribute('data-od-edit-layer-id') || '') === selectedId; });
    if (anchor < 0) anchor = Math.max(0, rows.indexOf(document.activeElement));
    var start = Math.min(anchor, end);
    var stop = Math.max(anchor, end);
    var elements = [];
    for (var i = start; i <= stop; i++) {
      var target = findById(rows[i].getAttribute('data-od-edit-layer-id') || '');
      if (target) elements.push(target);
    }
    if (!elements.length) return false;
    setSelectedTargets(elements);
    syncLayerMenuSelection(menu);
    for (var j = start; j <= stop; j++) {
      rows[j].setAttribute('data-od-edit-layer-range', 'true');
      if (j === start) rows[j].setAttribute('data-od-edit-layer-range-edge', start === stop ? 'single' : 'start');
      if (j === stop && start !== stop) rows[j].setAttribute('data-od-edit-layer-range-edge', 'end');
    }
    flashSelectionBadge('Range: ');
    updateLayerMenuHint(menu, row);
    row.focus({ preventScroll: true });
    return true;
  }
  function handleLayerMenuKeydown(ev, menu){
    if (ev.key === 'Escape') {
      removeLayerMenu();
      ev.preventDefault();
      ev.stopPropagation();
      return true;
    }
    var rows = Array.prototype.slice.call(menu.querySelectorAll('button'));
    if (!rows.length) return false;
    var index = rows.indexOf(document.activeElement);
    if (index < 0) index = Math.max(0, rows.indexOf(menu.querySelector('[data-od-edit-layer-selected="true"]')));
    if ((ev.ctrlKey || ev.metaKey) && ev.shiftKey && !ev.altKey && String(ev.key).toLowerCase() === 'a' && invertLayerMenuRows(menu, rows, rows[index])) {
      ev.preventDefault();
      ev.stopPropagation();
      return true;
    }
    if ((ev.ctrlKey || ev.metaKey) && !ev.shiftKey && !ev.altKey && String(ev.key).toLowerCase() === 'a' && selectLayerMenuRows(menu, rows, rows[index])) {
      ev.preventDefault();
      ev.stopPropagation();
      return true;
    }
    if (ev.key === 'Enter' || ev.key === ' ') {
      if ((ev.shiftKey || ev.ctrlKey || ev.metaKey) && toggleLayerMenuRowSelection(menu, rows[index])) {
        ev.preventDefault();
        ev.stopPropagation();
        return true;
      }
      rows[index].click();
      ev.preventDefault();
      ev.stopPropagation();
      return true;
    }
    if (ev.key === 'Home' || ev.key === 'End') {
      rows[ev.key === 'Home' ? 0 : rows.length - 1].focus({ preventScroll: true });
      ev.preventDefault();
      ev.stopPropagation();
      return true;
    }
    if (!ev.ctrlKey && !ev.metaKey && !ev.altKey && ev.key === 'Backspace') {
      layerMenuSearchText = layerMenuSearchText.slice(0, -1);
      updateLayerMenuSearch(menu, rows);
      ev.preventDefault();
      ev.stopPropagation();
      return true;
    }
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') {
      var depthNext = ev.key === 'ArrowLeft' ? index + 1 : index - 1;
      if (depthNext >= 0 && depthNext < rows.length) {
        rows[depthNext].focus({ preventScroll: true });
        updateLayerMenuHint(menu, rows[depthNext]);
      } else {
        flashLayerMenuHint(menu, rows[index], ev.key === 'ArrowLeft' ? 'No parent layer' : 'No child layer');
      }
      ev.preventDefault();
      ev.stopPropagation();
      return true;
    }
    if (!ev.ctrlKey && !ev.metaKey && !ev.altKey && ev.key.length === 1 && ev.key !== ' ') {
      layerMenuSearchText += ev.key.toLowerCase();
      updateLayerMenuSearch(menu, rows);
      ev.preventDefault();
      ev.stopPropagation();
      return true;
    }
    if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return false;
    var next = ev.key === 'ArrowDown'
      ? (index + 1) % rows.length
      : (index - 1 + rows.length) % rows.length;
    if (ev.shiftKey && includeLayerMenuRow(menu, rows[next])) {
      ev.preventDefault();
      ev.stopPropagation();
      return true;
    }
    rows[next].focus({ preventScroll: true });
    ev.preventDefault();
    ev.stopPropagation();
    return true;
  }
  function showLayerMenu(event){
    var targets = layerMenuTargets(event);
    if (!targets.length) return false;
    removeLayerMenu();
    var menu = document.createElement('div');
    menu.setAttribute('data-od-edit-layer-menu', 'true');
    menu.setAttribute('role', 'menu');
    var items = targets.slice(0, 8).map(function(target){
      var depth = 0;
      var node = target.parentElement;
      while (node && node !== document.body && node !== document.documentElement) {
        if (!isHostNode(node)) depth++;
        node = node.parentElement;
      }
      return { target: target, depth: depth };
    });
    var minDepth = items.reduce(function(min, item){ return Math.min(min, item.depth); }, items[0].depth);
    for (var i = 0; i < items.length; i++) {
      (function(item){
        var target = item.target;
        var id = stableId(target);
        var kind = inferKind(target);
        var targetLabel = labelFor(target, id, kind);
        var layerName = layerNameFor(target);
        var layerPath = labelPathFor(target);
        var row = document.createElement('button');
        row.type = 'button';
        row.setAttribute('role', 'menuitem');
        var isSelectedLayer = selectedIds.indexOf(id) >= 0;
        var relationLabel = layerRelationLabel(target, isSelectedLayer);
        row.setAttribute('data-od-edit-layer-id', id);
        if (isSelectedLayer) row.setAttribute('data-od-edit-layer-selected', 'true');
        row.setAttribute('data-od-edit-layer-relation', relationLabel);
        row.setAttribute('data-od-edit-layer-search', [targetLabel, layerName, id].join(' '));
        row.setAttribute('data-od-edit-layer-path', layerPath);
        if (targetLabel !== layerName) row.title = targetLabel;
        row.style.paddingLeft = formatPx(8 + Math.max(0, item.depth - minDepth) * 10);
        var name = document.createElement('span');
        name.setAttribute('data-od-edit-layer-name', 'true');
        name.setAttribute('data-od-edit-layer-name-base', siblingPositionLabel(target) + layerName);
        name.textContent = (isSelectedLayer ? '* ' : '') + name.getAttribute('data-od-edit-layer-name-base');
        var relation = document.createElement('span');
        relation.setAttribute('data-od-edit-layer-relation-label', 'true');
        relation.textContent = relationLabel;
        row.appendChild(name);
        row.appendChild(relation);
        row.addEventListener('mouseenter', function(){
          previewLayerTarget(target);
          updateLayerMenuHint(menu, row);
        });
        row.addEventListener('mouseleave', function(){
          if (document.activeElement !== row) removeLayerPreview();
        });
        row.addEventListener('focus', function(){
          previewLayerTarget(target);
          updateLayerMenuHint(menu, row);
        });
        row.addEventListener('click', function(ev){
          ev.preventDefault();
          ev.stopPropagation();
          if (ev.shiftKey && !ev.ctrlKey && !ev.metaKey) {
            selectLayerMenuRange(menu, row);
            return;
          }
          if (ev.ctrlKey || ev.metaKey) {
            toggleLayerMenuRowSelection(menu, row);
            return;
          }
          postSelectedTarget(target);
          flashSelectionBadge('Selected: ');
          removeLayerMenu();
        });
        menu.appendChild(row);
      })(items[i]);
    }
    var hint = document.createElement('div');
    hint.setAttribute('data-od-edit-layer-hint', 'true');
    menu.appendChild(hint);
    document.documentElement.appendChild(menu);
    var width = Math.max(180, menu.offsetWidth || 0);
    var height = Math.max(32, menu.offsetHeight || 0);
    menu.style.left = formatPx(Math.min(event.clientX, Math.max(8, window.innerWidth - width - 8)));
    menu.style.top = formatPx(Math.min(event.clientY, Math.max(8, window.innerHeight - height - 8)));
    var activeRow = menu.querySelector('[data-od-edit-layer-selected="true"]') || menu.querySelector('button');
    if (activeRow && activeRow.focus) activeRow.focus({ preventScroll: true });
    if (activeRow) updateLayerMenuHint(menu, activeRow);
    return true;
  }
  function isMarqueeStartTarget(el){
    if (!el) return false;
    var rect = el.getBoundingClientRect();
    var viewportArea = Math.max(1, window.innerWidth * window.innerHeight);
    return rect.width * rect.height > viewportArea * 0.35;
  }
  function isTypingTarget(el){
    if (!el || el === document.body || el === document.documentElement) return false;
    if (el.isContentEditable) return true;
    var tagName = el.tagName ? el.tagName.toLowerCase() : '';
    return tagName === 'input' || tagName === 'textarea' || tagName === 'select';
  }
  function camelToKebab(name){ return String(name).replace(/[A-Z]/g, function(m){ return '-' + m.toLowerCase(); }); }
  function formatPx(value){
    var rounded = Math.round(value * 10) / 10;
    return (Object.is(rounded, -0) ? 0 : rounded) + 'px';
  }
  function readTranslate(value){
    var match = String(value || '').trim().match(/^translate\\(\\s*(-?\\d+(?:\\.\\d+)?)px\\s*,\\s*(-?\\d+(?:\\.\\d+)?)px\\s*\\)$/i);
    return match ? { x: Number(match[1]), y: Number(match[2]) } : { x: 0, y: 0 };
  }
  function translateStyle(x, y){
    return 'translate(' + formatPx(x) + ', ' + formatPx(y) + ')';
  }
  function cssEscapeId(value){ if (typeof CSS !== 'undefined' && CSS.escape) return CSS.escape(value); return String(value).replace(/"/g, '\\\\"'); }
  function findById(id){
    if (!id) return null;
    if (id === '__body__') return document.body;
    var el = document.querySelector('[data-od-id="' + cssEscapeId(id) + '"]')
          || document.querySelector('[data-od-runtime-id="' + cssEscapeId(id) + '"]')
          || document.querySelector('[' + sourcePathAttr + '="' + cssEscapeId(id) + '"]')
          || document.getElementById(id);
    if (el) return el;
    if (typeof id === 'string' && id.indexOf('path-') === 0) {
      var parts = id.slice('path-'.length).split('-').map(function(s){ return Number(s); });
      var node = document.body;
      for (var i = 0; i < parts.length; i++) {
        if (!node) return null;
        var idx = parts[i];
        if (!Number.isInteger(idx) || idx < 0) return null;
        var children = Array.prototype.slice.call(node.children).filter(function(c){ return !isHostNode(c); });
        node = children[idx] || null;
      }
      return node;
    }
    return null;
  }
  function applyInlineStyles(el, styles){
    var keys = Object.keys(styles || {});
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var value = styles[key];
      var cssName = camelToKebab(key);
      if (typeof value !== 'string' || value.trim() === '') el.style.removeProperty(cssName);
      else el.style.setProperty(cssName, value.trim());
    }
  }
  function postDirectStyle(el, styles, label){
    var id = stableId(el);
    try {
      window.parent.postMessage({
        type: 'od-edit-direct-style',
        id: id,
        styles: styles,
        target: targetFrom(el, true),
        label: label || 'Move: ' + labelFor(el, id, inferKind(el))
      }, '*');
    } catch (_) {}
  }
  function postDirectStyles(changes, label){
    try {
      window.parent.postMessage({
        type: 'od-edit-direct-styles',
        changes: changes,
        label: label
      }, '*');
    } catch (_) {}
  }
  function postRemove(el){
    var id = stableId(el);
    try {
      window.parent.postMessage({
        type: 'od-edit-remove',
        id: id,
        target: targetFrom(el, true),
        label: 'Delete: ' + labelFor(el, id, inferKind(el))
      }, '*');
    } catch (_) {}
  }
  function postDuplicate(el, offsetX, offsetY){
    var id = stableId(el);
    try {
      window.parent.postMessage({
        type: 'od-edit-duplicate',
        id: id,
        offsetX: offsetX,
        offsetY: offsetY,
        target: targetFrom(el, true),
        label: 'Duplicate: ' + labelFor(el, id, inferKind(el))
      }, '*');
    } catch (_) {}
  }
  function postDuplicates(el, duplicates, label){
    var id = stableId(el);
    try {
      window.parent.postMessage({
        type: 'od-edit-duplicates',
        id: id,
        duplicates: duplicates,
        target: targetFrom(el, true),
        label: label || 'Duplicate: ' + labelFor(el, id, inferKind(el))
      }, '*');
    } catch (_) {}
  }
  function moveStyles(el, dx, dy){
    var current = readTranslate(el.style.transform);
    var nextX = current.x + (typeof dx === 'number' ? dx : 0);
    var nextY = current.y + (typeof dy === 'number' ? dy : 0);
    return { transform: translateStyle(nextX, nextY) };
  }
  function alignContainerRect(el, action, rect){
    var horizontal = action === 'left' || action === 'center' || action === 'right';
    var parent = el.parentElement;
    while (parent && parent !== document.body && parent !== document.documentElement) {
      var parentRect = parent.getBoundingClientRect();
      var hasRoom = horizontal
        ? parentRect.width > rect.width + 8
        : parentRect.height > rect.height + 8;
      if (hasRoom) return parentRect;
      parent = parent.parentElement;
    }
    return el.parentElement ? el.parentElement.getBoundingClientRect() : null;
  }
  function alignStyles(el, action){
    var rect = el.getBoundingClientRect();
    var parentRect = alignContainerRect(el, action, rect);
    if (!parentRect) return null;
    var dx = null;
    var dy = null;
    if (action === 'left') dx = parentRect.left - rect.left;
    else if (action === 'center') dx = (parentRect.left + parentRect.width / 2) - (rect.left + rect.width / 2);
    else if (action === 'right') dx = parentRect.right - rect.right;
    else if (action === 'top') dy = parentRect.top - rect.top;
    else if (action === 'middle') dy = (parentRect.top + parentRect.height / 2) - (rect.top + rect.height / 2);
    else if (action === 'bottom') dy = parentRect.bottom - rect.bottom;
    else return null;
    return moveStyles(el, dx, dy);
  }
  function selectedElements(){
    var elements = [];
    for (var i = 0; i < selectedIds.length; i++) {
      var el = findById(selectedIds[i]);
      if (el) elements.push(el);
    }
    return elements;
  }
  function selectionRect(elements){
    var first = elements[0].getBoundingClientRect();
    var left = first.left;
    var top = first.top;
    var right = first.right;
    var bottom = first.bottom;
    for (var i = 1; i < elements.length; i++) {
      var rect = elements[i].getBoundingClientRect();
      left = Math.min(left, rect.left);
      top = Math.min(top, rect.top);
      right = Math.max(right, rect.right);
      bottom = Math.max(bottom, rect.bottom);
    }
    return { left: left, top: top, right: right, bottom: bottom, width: right - left, height: bottom - top };
  }
  function evenGapForRects(rects, horizontal){
    var sorted = rects.slice().sort(function(a, b){ return horizontal ? a.left - b.left : a.top - b.top; });
    var gaps = [];
    for (var i = 1; i < sorted.length; i++) {
      var gap = horizontal ? sorted[i].left - sorted[i - 1].right : sorted[i].top - sorted[i - 1].bottom;
      if (gap < 0) return null;
      gaps.push(gap);
    }
    var first = gaps[0];
    for (var j = 1; j < gaps.length; j++) {
      if (Math.abs(gaps[j] - first) > 1) return null;
    }
    return first;
  }
  function hasMixedGapForRects(rects, horizontal){
    var sorted = rects.slice().sort(function(a, b){ return horizontal ? a.left - b.left : a.top - b.top; });
    var first = null;
    for (var i = 1; i < sorted.length; i++) {
      var gap = horizontal ? sorted[i].left - sorted[i - 1].right : sorted[i].top - sorted[i - 1].bottom;
      if (gap < 0) return false;
      if (first === null) first = gap;
      else if (Math.abs(gap - first) > 1) return true;
    }
    return false;
  }
  function evenGapLabel(elements){
    if (elements.length < 3) return '';
    var rects = elements.map(function(el){ return el.getBoundingClientRect(); });
    var xGap = evenGapForRects(rects, true);
    if (xGap !== null) return ' / Even Gap X ' + formatPx(xGap);
    var yGap = evenGapForRects(rects, false);
    if (yGap !== null) return ' / Even Gap Y ' + formatPx(yGap);
    if (hasMixedGapForRects(rects, true)) return ' / Mixed Gap X';
    if (hasMixedGapForRects(rects, false)) return ' / Mixed Gap Y';
    return '';
  }
  function rectFromPoints(startX, startY, endX, endY){
    var left = Math.min(startX, endX);
    var top = Math.min(startY, endY);
    var right = Math.max(startX, endX);
    var bottom = Math.max(startY, endY);
    return { left: left, top: top, right: right, bottom: bottom, width: right - left, height: bottom - top };
  }
  function rectsIntersect(a, b){
    return a.left <= b.right && a.right >= b.left && a.top <= b.bottom && a.bottom >= b.top;
  }
  function ensureMarqueeEl(){
    var el = document.querySelector('[data-od-edit-marquee]');
    if (!el) {
      el = document.createElement('div');
      el.setAttribute('data-od-edit-marquee', 'true');
      document.documentElement.appendChild(el);
    }
    return el;
  }
  function removeMarqueeEl(){
    var el = document.querySelector('[data-od-edit-marquee]');
    if (el && el.parentElement) el.parentElement.removeChild(el);
  }
  function ensureMeasureEl(){
    var el = document.querySelector('[data-od-edit-measure]');
    if (!el) {
      el = document.createElement('div');
      el.setAttribute('data-od-edit-measure', 'true');
      document.documentElement.appendChild(el);
    }
    return el;
  }
  function removeMeasureEl(){
    var el = document.querySelector('[data-od-edit-measure]');
    if (el && el.parentElement) el.parentElement.removeChild(el);
  }
  function ensureSnapGuideEl(){
    var el = document.querySelector('[data-od-edit-snap-guide]');
    if (!el) {
      el = document.createElement('div');
      el.setAttribute('data-od-edit-snap-guide', 'true');
      document.documentElement.appendChild(el);
    }
    return el;
  }
  function removeSnapGuideEl(){
    var el = document.querySelector('[data-od-edit-snap-guide]');
    if (el && el.parentElement) el.parentElement.removeChild(el);
  }
  function ensureSelectionBadgeEl(){
    var el = document.querySelector('[data-od-edit-selection-badge]');
    if (!el) {
      el = document.createElement('div');
      el.setAttribute('data-od-edit-selection-badge', 'true');
      document.documentElement.appendChild(el);
    }
    return el;
  }
  function removeSelectionBadgeEl(){
    var el = document.querySelector('[data-od-edit-selection-badge]');
    if (el && el.parentElement) el.parentElement.removeChild(el);
  }
  function labelPathFor(el){
    var labels = [];
    var node = el;
    while (node && node !== document.body && node !== document.documentElement) {
      if (isSourceMappable(node) && isDiscoveryTarget(node)) labels.unshift(layerNameFor(node));
      node = node.parentElement;
    }
    return labels.slice(-3).join(' > ');
  }
  function layerNameFor(el){
    var tag = el.tagName ? el.tagName.toLowerCase() : 'element';
    var explicit = el.getAttribute('id') || el.getAttribute('data-od-id') || '';
    if (explicit && explicit.indexOf('path-') !== 0) return tag + ' #' + explicit;
    var className = typeof el.className === 'string' ? el.className.trim().split(/\\s+/)[0] : '';
    if (className) return tag + '.' + className;
    return tag + ' #' + stableId(el);
  }
  function siblingPositionLabel(el){
    var siblings = selectableSiblingTargets(el);
    if (siblings.length < 2) return '';
    var index = siblings.indexOf(el);
    return index >= 0 ? (index + 1) + '/' + siblings.length + ' - ' : '';
  }
  function updateSelectionBadge(){
    var elements = selectedElements();
    if (!elements.length) {
      removeSelectionBadgeEl();
      return;
    }
    var bounds = selectionRect(elements);
    var el = ensureSelectionBadgeEl();
    var label = elements.length === 1 ? siblingPositionLabel(elements[0]) + labelPathFor(elements[0]) : elements.length + ' selected' + evenGapLabel(elements);
    el.textContent = selectionBadgeOverride || (selectionBadgePrefix + label);
    el.style.left = formatPx(Math.max(8, Math.min(bounds.left, window.innerWidth - 40)));
    el.style.top = formatPx(Math.max(8, bounds.top - 28));
  }
  function flashSelectionBadge(prefix){
    selectionBadgePrefix = prefix;
    updateSelectionBadge();
    if (selectionBadgeTimer) clearTimeout(selectionBadgeTimer);
    selectionBadgeTimer = setTimeout(function(){
      selectionBadgePrefix = '';
      updateSelectionBadge();
    }, 700);
  }
  function stripDuplicateIdentity(root){
    var nodes = [root].concat(Array.prototype.slice.call(root.querySelectorAll('*')));
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].removeAttribute('id');
      nodes[i].removeAttribute('data-od-id');
      nodes[i].removeAttribute('data-od-runtime-id');
      nodes[i].removeAttribute(sourcePathAttr);
    }
  }
  function duplicateManyTargets(el, placements){
    if (!el || !el.parentElement || el === document.body) return false;
    var anchor = el.nextSibling;
    var clones = [];
    for (var i = 0; i < placements.length; i++) {
      var clone = el.cloneNode(true);
      stripDuplicateIdentity(clone);
      el.parentElement.insertBefore(clone, anchor);
      clones.push({ el: clone, desiredLeft: placements[i].desiredLeft, desiredTop: placements[i].desiredTop });
    }
    var duplicates = [];
    for (var j = 0; j < clones.length; j++) {
      var item = clones[j];
      var cloneRect = item.el.getBoundingClientRect();
      var correctionX = item.desiredLeft - cloneRect.left;
      var correctionY = item.desiredTop - cloneRect.top;
      applyInlineStyles(item.el, moveStyles(item.el, correctionX, correctionY));
      duplicates.push({ offsetX: correctionX, offsetY: correctionY });
    }
    setTimeout(postTargets, 0);
    return duplicates;
  }
  function duplicateTarget(el, offsetX, offsetY){
    if (!el || !el.parentElement || el === document.body) return false;
    var pasteOffsetX = typeof offsetX === 'number' ? offsetX : 16;
    var pasteOffsetY = typeof offsetY === 'number' ? offsetY : 16;
    var sourceRect = el.getBoundingClientRect();
    var duplicates = duplicateManyTargets(el, [{ desiredLeft: sourceRect.left + pasteOffsetX, desiredTop: sourceRect.top + pasteOffsetY }]);
    if (!duplicates || !duplicates.length) return false;
    postDuplicate(el, duplicates[0].offsetX, duplicates[0].offsetY);
    return true;
  }
  function copySelectedTarget(){
    var target = findById(selectedId);
    if (!target || target === document.body) return false;
    copiedElementId = stableId(target);
    return true;
  }
  function isTransparentColor(value){
    var normalized = String(value || '').replace(/\s+/g, '').toLowerCase();
    return !normalized || normalized === 'transparent' || normalized === 'rgba(0,0,0,0)' || normalized === 'rgb(0,0,0,0)';
  }
  function colorToHex(value){
    var raw = String(value || '').trim();
    if (/^#[0-9a-f]{3,8}$/i.test(raw)) return raw;
    var match = raw.match(/^rgba?\\(\\s*(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)(?:\\s*,\\s*([\\d.]+))?\\s*\\)$/i);
    if (!match || (match[4] && Number(match[4]) < 1)) return '';
    function part(value){ return Math.max(0, Math.min(255, Number(value))).toString(16).padStart(2, '0'); }
    return '#' + part(match[1]) + part(match[2]) + part(match[3]);
  }
  function copiedStyleValue(prop, value){
    if (prop === 'color' || prop === 'backgroundColor' || prop === 'borderColor') return colorToHex(value);
    return value;
  }
  function copySelectedStyles(){
    var target = findById(selectedId);
    if (!target || target === document.body) return false;
    var all = stylesFor(target);
    copiedStyles = {};
    for (var i = 0; i < copyStyleProps.length; i++) {
      var prop = copyStyleProps[i];
      var value = all[prop];
      if (!value || (prop === 'backgroundColor' && isTransparentColor(value))) continue;
      var copied = copiedStyleValue(prop, value);
      if (!copied) continue;
      copiedStyles[prop] = copied;
    }
    return Object.keys(copiedStyles).length > 0;
  }
  function pasteCopiedStyles(){
    if (!copiedStyles) return false;
    var elements = selectedElements();
    if (!elements.length && selectedId) {
      var target = findById(selectedId);
      if (target) elements = [target];
    }
    if (!elements.length) return false;
    if (elements.length === 1) {
      applyInlineStyles(elements[0], copiedStyles);
      postDirectStyle(elements[0], copiedStyles, 'Paste properties');
      setTimeout(postTargets, 0);
      return true;
    }
    var changes = [];
    for (var i = 0; i < elements.length; i++) {
      applyInlineStyles(elements[i], copiedStyles);
      changes.push({ id: stableId(elements[i]), styles: copiedStyles, target: targetFrom(elements[i], true) });
    }
    postDirectStyles(changes, 'Paste properties');
    setTimeout(postTargets, 0);
    return true;
  }
  function pasteCopiedTarget(overSelection){
    var source = findById(copiedElementId);
    if (overSelection && source && selectedId) {
      var sourceRect = source.getBoundingClientRect();
      var targets = selectedIds.length > 1 ? selectedElements() : [findById(selectedId)];
      var placements = [];
      for (var i = 0; i < targets.length; i++) {
        var target = targets[i];
        if (!target || target === document.body || target === source) continue;
        var targetRect = target.getBoundingClientRect();
        placements.push({ desiredLeft: targetRect.left, desiredTop: targetRect.top, offsetX: targetRect.left - sourceRect.left, offsetY: targetRect.top - sourceRect.top });
      }
      if (placements.length === 1) {
        return duplicateTarget(source, placements[0].offsetX, placements[0].offsetY);
      }
      if (placements.length > 1) {
        var duplicates = duplicateManyTargets(source, placements);
        if (duplicates && duplicates.length) {
          postDuplicates(source, duplicates, 'Paste over selection');
          return true;
        }
      }
    }
    return duplicateTarget(source);
  }
  function appendMeasureBound(root, rect){
    var el = document.createElement('div');
    el.setAttribute('data-od-edit-measure-bound', 'true');
    el.style.left = formatPx(rect.left);
    el.style.top = formatPx(rect.top);
    el.style.width = formatPx(rect.width);
    el.style.height = formatPx(rect.height);
    root.appendChild(el);
  }
  function appendMeasureLine(root, x1, y1, x2, y2, label){
    var horizontal = Math.abs(x2 - x1) >= Math.abs(y2 - y1);
    var line = document.createElement('div');
    line.setAttribute('data-od-edit-measure-line', horizontal ? 'horizontal' : 'vertical');
    line.style.left = formatPx(Math.min(x1, x2));
    line.style.top = formatPx(Math.min(y1, y2));
    line.style.width = formatPx(horizontal ? Math.abs(x2 - x1) : 1);
    line.style.height = formatPx(horizontal ? 1 : Math.abs(y2 - y1));
    root.appendChild(line);
    var labelEl = document.createElement('div');
    labelEl.setAttribute('data-od-edit-measure-label', 'true');
    labelEl.textContent = label;
    labelEl.style.left = formatPx((x1 + x2) / 2);
    labelEl.style.top = formatPx((y1 + y2) / 2);
    root.appendChild(labelEl);
  }
  function updateMeasure(ev){
    if (!enabled || !ev || !ev.altKey || !selectedId || (dragState && dragState.active)) {
      removeMeasureEl();
      return;
    }
    measureHoverTarget = closestTarget(ev);
    if (!measureHoverTarget || selectedIds.indexOf(stableId(measureHoverTarget)) >= 0) {
      removeMeasureEl();
      return;
    }
    var elements = selectedElements();
    if (!elements.length) {
      removeMeasureEl();
      return;
    }
    var sourceRect = selectionRect(elements);
    var targetRect = measureHoverTarget.getBoundingClientRect();
    var root = ensureMeasureEl();
    root.textContent = '';
    appendMeasureBound(root, sourceRect);
    appendMeasureBound(root, targetRect);
    if (sourceRect.right <= targetRect.left || targetRect.right <= sourceRect.left) {
      var leftRect = sourceRect.right <= targetRect.left ? sourceRect : targetRect;
      var rightRect = leftRect === sourceRect ? targetRect : sourceRect;
      var y = Math.max(Math.min(sourceRect.bottom, targetRect.bottom), Math.min(sourceRect.top, targetRect.top));
      appendMeasureLine(root, leftRect.right, y, rightRect.left, y, 'Gap X ' + formatPx(rightRect.left - leftRect.right));
    }
    if (sourceRect.bottom <= targetRect.top || targetRect.bottom <= sourceRect.top) {
      var topRect = sourceRect.bottom <= targetRect.top ? sourceRect : targetRect;
      var bottomRect = topRect === sourceRect ? targetRect : sourceRect;
      var x = Math.max(Math.min(sourceRect.right, targetRect.right), Math.min(sourceRect.left, targetRect.left));
      appendMeasureLine(root, x, topRect.bottom, x, bottomRect.top, 'Gap Y ' + formatPx(bottomRect.top - topRect.bottom));
    }
  }
  function offsetRect(rect, dx, dy){
    return {
      left: rect.left + dx,
      top: rect.top + dy,
      right: rect.right + dx,
      bottom: rect.bottom + dy,
      width: rect.width,
      height: rect.height
    };
  }
  function snapValues(rect, horizontal){
    return horizontal
      ? [rect.left, rect.left + rect.width / 2, rect.right]
      : [rect.top, rect.top + rect.height / 2, rect.bottom];
  }
  function gapBetweenRects(a, b, horizontal){
    if (horizontal) {
      if (a.right <= b.left) return b.left - a.right;
      if (b.right <= a.left) return a.left - b.right;
    } else {
      if (a.bottom <= b.top) return b.top - a.bottom;
      if (b.bottom <= a.top) return a.top - b.bottom;
    }
    return null;
  }
  function snapCandidates(excluded){
    var nodes = Array.prototype.slice.call(document.body ? document.body.querySelectorAll(discoverySelector) : []);
    var candidates = [];
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (!isSourceMappable(node) || isHostNode(node) || excluded[stableId(node)]) continue;
      var rect = node.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) continue;
      candidates.push({ rect: rect });
    }
    return candidates;
  }
  function snapDelta(dx, dy, lockAxis){
    var threshold = 6;
    var excluded = {};
    for (var i = 0; i < dragState.items.length; i++) excluded[dragState.items[i].id] = true;
    if (dragState.sourceEl) excluded[stableId(dragState.sourceEl)] = true;
    var moving = offsetRect(dragState.startRect, dx, dy);
    var candidates = snapCandidates(excluded);
    var snap = { dx: 0, dy: 0, vertical: null, horizontal: null };
    var bestX = threshold + 1;
    var bestY = threshold + 1;
    var movingX = snapValues(moving, true);
    var movingY = snapValues(moving, false);
    for (var c = 0; c < candidates.length; c++) {
      var rect = candidates[c].rect;
      var targetX = snapValues(rect, true);
      var targetY = snapValues(rect, false);
      if (lockAxis !== 'y') {
        for (var ix = 0; ix < movingX.length; ix++) {
          for (var jx = 0; jx < targetX.length; jx++) {
            var diffX = targetX[jx] - movingX[ix];
            if (Math.abs(diffX) < Math.abs(bestX)) {
              bestX = diffX;
              snap.vertical = { x: targetX[jx], top: Math.min(moving.top, rect.top) - 8, bottom: Math.max(moving.bottom, rect.bottom) + 8, gap: gapBetweenRects(moving, rect, false) };
            }
          }
        }
      }
      if (lockAxis !== 'x') {
        for (var iy = 0; iy < movingY.length; iy++) {
          for (var jy = 0; jy < targetY.length; jy++) {
            var diffY = targetY[jy] - movingY[iy];
            if (Math.abs(diffY) < Math.abs(bestY)) {
              bestY = diffY;
              snap.horizontal = { y: targetY[jy], left: Math.min(moving.left, rect.left) - 8, right: Math.max(moving.right, rect.right) + 8, gap: gapBetweenRects(moving, rect, true) };
            }
          }
        }
      }
    }
    if (Math.abs(bestX) <= threshold) snap.dx = bestX;
    else snap.vertical = null;
    if (Math.abs(bestY) <= threshold) snap.dy = bestY;
    else snap.horizontal = null;
    return snap;
  }
  function drawSnapGuide(snap, dx, dy){
    if (!snap.vertical && !snap.horizontal) {
      removeSnapGuideEl();
      return;
    }
    var root = ensureSnapGuideEl();
    root.textContent = '';
    if (snap.vertical) {
      var vertical = document.createElement('div');
      vertical.setAttribute('data-od-edit-snap-line', 'vertical');
      vertical.style.left = formatPx(snap.vertical.x);
      vertical.style.top = formatPx(snap.vertical.top);
      vertical.style.height = formatPx(snap.vertical.bottom - snap.vertical.top);
      root.appendChild(vertical);
      var verticalLabel = document.createElement('div');
      verticalLabel.setAttribute('data-od-edit-snap-label', 'vertical');
      verticalLabel.textContent = 'Snap X ' + formatPx(dx) + (snap.vertical.gap === null ? '' : ' / Gap ' + formatPx(snap.vertical.gap));
      verticalLabel.style.left = formatPx(snap.vertical.x);
      verticalLabel.style.top = formatPx(snap.vertical.top);
      root.appendChild(verticalLabel);
    }
    if (snap.horizontal) {
      var horizontal = document.createElement('div');
      horizontal.setAttribute('data-od-edit-snap-line', 'horizontal');
      horizontal.style.left = formatPx(snap.horizontal.left);
      horizontal.style.top = formatPx(snap.horizontal.y);
      horizontal.style.width = formatPx(snap.horizontal.right - snap.horizontal.left);
      root.appendChild(horizontal);
      var horizontalLabel = document.createElement('div');
      horizontalLabel.setAttribute('data-od-edit-snap-label', 'horizontal');
      horizontalLabel.textContent = 'Snap Y ' + formatPx(dy) + (snap.horizontal.gap === null ? '' : ' / Gap ' + formatPx(snap.horizontal.gap));
      horizontalLabel.style.left = formatPx(snap.horizontal.left);
      horizontalLabel.style.top = formatPx(snap.horizontal.y);
      root.appendChild(horizontalLabel);
    }
  }
  function drawMarquee(rect){
    var el = ensureMarqueeEl();
    el.style.left = rect.left + 'px';
    el.style.top = rect.top + 'px';
    el.style.width = rect.width + 'px';
    el.style.height = rect.height + 'px';
  }
  function marqueeElements(rect){
    var nodes = Array.prototype.slice.call(document.body ? document.body.querySelectorAll(discoverySelector) : []);
    var matches = [];
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (!isSourceMappable(node) || isHostNode(node)) continue;
      var nodeRect = node.getBoundingClientRect();
      if (nodeRect.width < 4 || nodeRect.height < 4) continue;
      if (rectsIntersect(rect, nodeRect)) matches.push(node);
    }
    return matches.filter(function(node){
      return !matches.some(function(other){ return other !== node && node.contains(other); });
    });
  }
  function alignToRectStyles(el, action, bounds){
    var rect = el.getBoundingClientRect();
    var dx = null;
    var dy = null;
    if (action === 'left') dx = bounds.left - rect.left;
    else if (action === 'center') dx = (bounds.left + bounds.width / 2) - (rect.left + rect.width / 2);
    else if (action === 'right') dx = bounds.right - rect.right;
    else if (action === 'top') dy = bounds.top - rect.top;
    else if (action === 'middle') dy = (bounds.top + bounds.height / 2) - (rect.top + rect.height / 2);
    else if (action === 'bottom') dy = bounds.bottom - rect.bottom;
    else return null;
    return moveStyles(el, dx, dy);
  }
  function distributeSelectedTargets(action){
    var elements = selectedElements();
    if (elements.length < 3) return false;
    var horizontal = action === 'distribute-horizontal';
    if (!horizontal && action !== 'distribute-vertical') return false;
    var items = elements.map(function(el){ return { el: el, rect: el.getBoundingClientRect() }; });
    items.sort(function(a, b){ return horizontal ? a.rect.left - b.rect.left : a.rect.top - b.rect.top; });
    var start = horizontal ? items[0].rect.left : items[0].rect.top;
    var endRect = items[items.length - 1].rect;
    var end = horizontal ? endRect.right : endRect.bottom;
    var totalSize = 0;
    for (var i = 0; i < items.length; i++) totalSize += horizontal ? items[i].rect.width : items[i].rect.height;
    var gap = (end - start - totalSize) / (items.length - 1);
    var cursor = start;
    var changes = [];
    for (var j = 0; j < items.length; j++) {
      var item = items[j];
      var current = horizontal ? item.rect.left : item.rect.top;
      var delta = cursor - current;
      var styles = moveStyles(item.el, horizontal ? delta : 0, horizontal ? 0 : delta);
      applyInlineStyles(item.el, styles);
      changes.push({ id: stableId(item.el), styles: styles, target: targetFrom(item.el, true) });
      cursor += (horizontal ? item.rect.width : item.rect.height) + gap;
    }
    postDirectStyles(changes, horizontal ? 'Distribute horizontal spacing' : 'Distribute vertical spacing');
    flashSelectionBadge(horizontal ? 'Distributed X: ' : 'Distributed Y: ');
    setTimeout(postTargets, 0);
    return true;
  }
  function nudgeSelectedTargets(dx, dy){
    var elements = selectedElements();
    if (elements.length < 2) return false;
    var changes = [];
    for (var i = 0; i < elements.length; i++) {
      var el = elements[i];
      var styles = moveStyles(el, dx, dy);
      applyInlineStyles(el, styles);
      changes.push({ id: stableId(el), styles: styles, target: targetFrom(el, true) });
    }
    pendingNudgeChanges = changes;
    if (nudgeSaveTimer) clearTimeout(nudgeSaveTimer);
    nudgeSaveTimer = setTimeout(function(){
      nudgeSaveTimer = null;
      if (!pendingNudgeChanges) return;
      postDirectStyles(pendingNudgeChanges, 'Nudge selection');
      pendingNudgeChanges = null;
      setTimeout(postTargets, 0);
    }, 160);
    return true;
  }
  function alignSelectedTargets(action){
    if (distributeSelectedTargets(action)) return true;
    var elements = selectedElements();
    if (elements.length < 2) return false;
    var bounds = selectionRect(elements);
    var changes = [];
    for (var i = 0; i < elements.length; i++) {
      var el = elements[i];
      var styles = alignToRectStyles(el, action, bounds);
      if (!styles) continue;
      applyInlineStyles(el, styles);
      changes.push({ id: stableId(el), styles: styles, target: targetFrom(el, true) });
    }
    if (!changes.length) return false;
    postDirectStyles(changes, 'Align: ' + action);
    setTimeout(postTargets, 0);
    return true;
  }
  function applyPreviewStyles(id, styles, version){
    var el = findById(id);
    if (!el) {
      window.parent.postMessage({ type: 'od-edit-preview-style-applied', id: id || '', version: Number(version) || 0, ok: false, error: 'Target not found' }, '*');
      return;
    }
    var keys = Object.keys(styles || {});
    try {
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        var value = styles[key];
        var cssName = camelToKebab(key);
        if (typeof value !== 'string' || value.trim() === '') el.style.removeProperty(cssName);
        else el.style.setProperty(cssName, value.trim());
      }
      window.parent.postMessage({ type: 'od-edit-preview-style-applied', id: id, version: Number(version) || 0, ok: true }, '*');
    } catch (e) {
      window.parent.postMessage({ type: 'od-edit-preview-style-applied', id: id, version: Number(version) || 0, ok: false, error: e && e.message ? String(e.message) : 'Could not apply preview styles' }, '*');
    }
  }
  window.addEventListener('message', function(ev){
    if (!ev.data) return;
    if (ev.data.type === 'od-edit-mode') {
      enabled = !!ev.data.enabled;
      document.documentElement.toggleAttribute('data-od-edit-mode', enabled);
      if (!enabled) clearSelectedTarget();
      if (enabled) setTimeout(postTargets, 0);
      return;
    }
    if (ev.data.type === 'od-edit-selected-target') {
      var nextId = ev.data.id || null;
      if (nextId && selectedId && nextId !== selectedId && Date.now() < ignoreHostSelectionUntil) return;
      if (nextId && selectedIds.length > 1 && selectedIds.indexOf(nextId) >= 0) {
        selectedId = nextId;
        syncSelectedOutlines();
      } else {
        setSelectedTarget(nextId);
      }
      return;
    }
    if (ev.data.type === 'od-edit-preview-style') {
      applyPreviewStyles(ev.data.id, ev.data.styles || {}, ev.data.version);
      return;
    }
    if (ev.data.type === 'od-edit-align') {
      if (selectedIds.length > 1 && alignSelectedTargets(ev.data.action)) return;
      var target = findById(ev.data.id || selectedId);
      if (!target) return;
      var styles = alignStyles(target, ev.data.action);
      if (!styles) return;
      applyInlineStyles(target, styles);
      postDirectStyle(target, styles, 'Align: ' + ev.data.action);
      setTimeout(postTargets, 0);
      return;
    }
  });
  document.addEventListener('pointerdown', function(ev){
    if (!enabled || ev.button !== 0) return;
    if (ev.target && ev.target.closest && ev.target.closest('[data-od-edit-layer-menu]')) return;
    var el = closestTarget(ev);
    if (!el || isMarqueeStartTarget(el)) {
      marqueeState = {
        startX: ev.clientX,
        startY: ev.clientY,
        currentX: ev.clientX,
        currentY: ev.clientY,
        active: false
      };
      return;
    }
    var id = stableId(el);
    var elements = selectedIds.length > 1 && selectedIds.indexOf(id) >= 0 ? selectedElements() : [el];
    var items = elements.map(function(item){
      var currentTranslate = readTranslate(item.style.transform);
      return {
        el: item,
        id: stableId(item),
        translateX: currentTranslate.x,
        translateY: currentTranslate.y
      };
    });
    dragState = {
      id: id,
      captureEl: el,
      items: items,
      sourceEl: el,
      duplicateMode: ev.altKey && items.length === 1,
      duplicateClone: null,
      startRect: selectionRect(elements),
      startX: ev.clientX,
      startY: ev.clientY,
      lockAxis: null,
      lastDx: 0,
      lastDy: 0,
      active: false
    };
    if (el.setPointerCapture) {
      try { el.setPointerCapture(ev.pointerId); } catch (_) {}
    }
  }, true);
  function updateMarquee(ev){
    if (!enabled || !marqueeState) return false;
    var dx = ev.clientX - marqueeState.startX;
    var dy = ev.clientY - marqueeState.startY;
    if (!marqueeState.active && Math.hypot(dx, dy) < 4) return true;
    marqueeState.active = true;
    marqueeState.currentX = ev.clientX;
    marqueeState.currentY = ev.clientY;
    drawMarquee(rectFromPoints(marqueeState.startX, marqueeState.startY, marqueeState.currentX, marqueeState.currentY));
    suppressNextClick = true;
    ev.preventDefault();
    ev.stopPropagation();
    return true;
  }
  function updateDrag(ev){
    if (updateMarquee(ev)) return;
    if (!enabled || !dragState) return;
    var dx = ev.clientX - dragState.startX;
    var dy = ev.clientY - dragState.startY;
    if (!dragState.active && Math.hypot(dx, dy) < 3) return;
    dragState.active = true;
    suppressNextClick = true;
    if (dragState.duplicateMode && !dragState.duplicateClone) {
      var clone = dragState.sourceEl.cloneNode(true);
      stripDuplicateIdentity(clone);
      dragState.sourceEl.parentElement.insertBefore(clone, dragState.sourceEl.nextSibling);
      dragState.duplicateClone = clone;
      dragState.items = [{
        el: clone,
        id: stableId(clone),
        translateX: dragState.items[0].translateX,
        translateY: dragState.items[0].translateY
      }];
    }
    if (ev.shiftKey) {
      if (!dragState.lockAxis) dragState.lockAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
      if (dragState.lockAxis === 'x') dy = 0;
      else dx = 0;
    } else {
      dragState.lockAxis = null;
    }
    var snapAxis = '';
    if (ev.ctrlKey || ev.metaKey) {
      removeSnapGuideEl();
    } else {
      var snap = snapDelta(dx, dy, dragState.lockAxis);
      dx += snap.dx;
      dy += snap.dy;
      drawSnapGuide(snap, dx, dy);
      snapAxis = snap.vertical && snap.horizontal ? 'xy' : (snap.vertical ? 'x' : (snap.horizontal ? 'y' : ''));
    }
    dragState.lastDx = dx;
    dragState.lastDy = dy;
    if (dragState.items.length === 1 && !dragState.duplicateMode) setSelectedTarget(dragState.id);
    for (var i = 0; i < dragState.items.length; i++) {
      var item = dragState.items[i];
      var styles = {
        transform: translateStyle(item.translateX + dx, item.translateY + dy)
      };
      applyInlineStyles(item.el, styles);
    }
    selectionBadgeOverride = snapAxis === 'x'
      ? 'Snap X ' + formatPx(dx)
      : (snapAxis === 'y'
        ? 'Snap Y ' + formatPx(dy)
        : (snapAxis === 'xy'
          ? 'Snap XY ' + formatPx(dx) + ', ' + formatPx(dy)
          : (dragState.lockAxis === 'x'
            ? 'Move X ' + formatPx(dx)
            : (dragState.lockAxis === 'y' ? 'Move Y ' + formatPx(dy) : 'Move ' + formatPx(dx) + ', ' + formatPx(dy)))));
    updateSelectionBadge();
    ev.preventDefault();
    ev.stopPropagation();
  }
  document.addEventListener('pointermove', updateDrag, true);
  document.addEventListener('pointermove', updateMeasure, true);
  document.addEventListener('mousemove', updateDrag, true);
  document.addEventListener('mousemove', updateMeasure, true);
  document.addEventListener('dragstart', function(ev){
    if (!enabled || (!dragState && !closestTarget(ev))) return;
    ev.preventDefault();
    ev.stopPropagation();
  }, true);
  document.addEventListener('selectstart', function(ev){
    if (!enabled || (!dragState && !closestTarget(ev))) return;
    ev.preventDefault();
    ev.stopPropagation();
  }, true);
  function finishMarquee(ev){
    if (!marqueeState) return false;
    var state = marqueeState;
    marqueeState = null;
    removeMarqueeEl();
    if (state.active) {
      setSelectedTargets(marqueeElements(rectFromPoints(state.startX, state.startY, state.currentX, state.currentY)));
      ev.preventDefault();
      ev.stopPropagation();
    } else {
      clearSelectedTarget();
      window.parent.postMessage({ type: 'od-edit-clear-selection' }, '*');
    }
    return true;
  }
  function finishDrag(ev){
    if (finishMarquee(ev)) return;
    if (!dragState) return;
    removeSnapGuideEl();
    selectionBadgeOverride = null;
    if (dragState.active) {
      if (dragState.duplicateMode) {
        postDuplicate(dragState.sourceEl, dragState.lastDx, dragState.lastDy);
      } else if (dragState.items.length === 1) {
        var item = dragState.items[0];
        var currentTranslate = readTranslate(item.el.style.transform);
        var styles = {
          transform: translateStyle(currentTranslate.x, currentTranslate.y)
        };
        postDirectStyle(item.el, styles);
      } else {
        var changes = [];
        for (var i = 0; i < dragState.items.length; i++) {
          var groupItem = dragState.items[i];
          var groupTranslate = readTranslate(groupItem.el.style.transform);
          var groupStyles = {
            transform: translateStyle(groupTranslate.x, groupTranslate.y)
          };
          changes.push({ id: groupItem.id, styles: groupStyles, target: targetFrom(groupItem.el, true) });
        }
        postDirectStyles(changes, 'Move selection');
      }
      setTimeout(postTargets, 0);
      if (ev) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    }
    if (dragState.captureEl && dragState.captureEl.releasePointerCapture) {
      try { dragState.captureEl.releasePointerCapture(ev.pointerId); } catch (_) {}
    }
    dragState = null;
  }
  document.addEventListener('pointerup', finishDrag, true);
  document.addEventListener('pointercancel', finishDrag, true);
  document.addEventListener('mouseup', finishDrag, true);
  document.addEventListener('keyup', function(ev){
    if (ev.key === 'Alt') removeMeasureEl();
  }, true);
  window.addEventListener('blur', removeMeasureEl);
  document.addEventListener('keydown', function(ev){
    if (!enabled || ev.defaultPrevented || isTypingTarget(ev.target)) return;
    var openLayerMenu = document.querySelector('[data-od-edit-layer-menu]');
    if (openLayerMenu && handleLayerMenuKeydown(ev, openLayerMenu)) return;
    if (ev.key === 'Escape') removeLayerMenu();
    if (!selectedId) {
      if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && String(ev.key).toLowerCase() === 'v' && pasteCopiedTarget(false)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      return;
    }
    if (ev.key === 'Escape') {
      setSelectedTarget(null);
      window.parent.postMessage({ type: 'od-edit-clear-selection' }, '*');
      ev.preventDefault();
      ev.stopPropagation();
      return;
    }
    if (ev.key === 'Tab') {
      var siblingTarget = findById(selectedId);
      if (siblingTarget && selectSiblingTarget(siblingTarget, ev.shiftKey ? -1 : 1)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      return;
    }
    if (ev.key === '\\\\' || ev.code === 'Backslash') {
      var parentShortcutTarget = findById(selectedId);
      if (parentShortcutTarget && selectParentTarget(parentShortcutTarget)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      return;
    }
    if (ev.key === 'Enter') {
      var hierarchyTarget = findById(selectedId);
      var hierarchyChanged = hierarchyTarget && (ev.shiftKey ? selectParentTarget(hierarchyTarget) : selectChildTargets(hierarchyTarget));
      if (hierarchyChanged) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      return;
    }
    if (ev.key === 'Delete' || ev.key === 'Backspace') {
      var selectedTarget = findById(selectedId);
      if (!selectedTarget || selectedTarget === document.body) return;
      postRemove(selectedTarget);
      selectedTarget.remove();
      clearSelectedTarget();
      setTimeout(postTargets, 0);
      ev.preventDefault();
      ev.stopPropagation();
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && String(ev.key).toLowerCase() === 'c') {
      if (copySelectedTarget()) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.altKey && String(ev.key).toLowerCase() === 'c') {
      if (copySelectedStyles()) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && ev.altKey && String(ev.key).toLowerCase() === 'v') {
      if (pasteCopiedStyles()) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && !ev.altKey && String(ev.key).toLowerCase() === 'v') {
      if (pasteCopiedTarget(ev.shiftKey)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      return;
    }
    if ((ev.ctrlKey || ev.metaKey) && String(ev.key).toLowerCase() === 'd') {
      var duplicateSource = findById(selectedId);
      if (duplicateTarget(duplicateSource)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      return;
    }
    var dx = 0;
    var dy = 0;
    if (ev.key === 'ArrowLeft') dx = -1;
    else if (ev.key === 'ArrowRight') dx = 1;
    else if (ev.key === 'ArrowUp') dy = -1;
    else if (ev.key === 'ArrowDown') dy = 1;
    else return;
    var amount = ev.shiftKey ? 10 : 1;
    if (nudgeSelectedTargets(dx * amount, dy * amount)) {
      ev.preventDefault();
      ev.stopPropagation();
      return;
    }
    var target = findById(selectedId);
    if (!target) return;
    var styles = moveStyles(target, dx * amount, dy * amount);
    applyInlineStyles(target, styles);
    postDirectStyle(target, styles, 'Nudge: ' + labelFor(target, selectedId, inferKind(target)));
    setTimeout(postTargets, 0);
    ev.preventDefault();
    ev.stopPropagation();
  }, true);
  document.addEventListener('click', function(ev){
    if (!enabled) return;
    if (ev.target && ev.target.closest && ev.target.closest('[data-od-edit-layer-menu]')) return;
    removeLayerMenu();
    if (suppressNextClick) {
      suppressNextClick = false;
      ev.preventDefault();
      ev.stopPropagation();
      return;
    }
    var el = (ev.ctrlKey || ev.metaKey) ? deepTarget(ev) : closestTarget(ev);
    if (!el) return;
    ev.preventDefault();
    ev.stopPropagation();
    if (ev.shiftKey) {
      var primary = toggleSelectedTarget(el);
      if (primary) window.parent.postMessage({ type: 'od-edit-select', target: targetFrom(primary, true) }, '*');
      else window.parent.postMessage({ type: 'od-edit-clear-selection' }, '*');
      return;
    }
    postSelectedTarget(el);
  }, true);
  document.addEventListener('contextmenu', function(ev){
    if (!enabled || isTypingTarget(ev.target)) return;
    if (!showLayerMenu(ev)) return;
    ev.preventDefault();
    ev.stopPropagation();
  }, true);
  document.addEventListener('dblclick', function(ev){
    if (!enabled || ev.shiftKey || ev.altKey || ev.ctrlKey || ev.metaKey) return;
    var target = selectedId ? findById(selectedId) : closestTarget(ev);
    if (!target || !selectChildTarget(target, { x: ev.clientX, y: ev.clientY })) return;
    ev.preventDefault();
    ev.stopPropagation();
  }, true);
  window.addEventListener('resize', postTargets);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', postTargets);
  else setTimeout(postTargets, 0);
  document.documentElement.toggleAttribute('data-od-edit-mode', enabled);
})();</script>`;
}

export function buildManualEditBridgeStyle(): string {
  return `<style data-od-edit-bridge-style>
html[data-od-edit-mode] body * { cursor: pointer !important; }
html[data-od-edit-mode] [data-od-id],
html[data-od-edit-mode] [data-od-runtime-id] { outline: 1px dashed rgba(37, 99, 235, 0.35); outline-offset: 3px; }
html[data-od-edit-mode] [data-od-id]:hover,
html[data-od-edit-mode] [data-od-runtime-id]:hover { outline: 2px solid #2563eb; }
html[data-od-edit-mode] [data-od-edit-selected] {
  outline: 2px solid #2563eb !important;
  outline-offset: 4px;
  box-shadow: 0 0 0 4px rgba(37, 99, 235, 0.16);
  cursor: move !important;
}
html[data-od-edit-mode] [data-od-edit-layer-menu] {
  position: fixed;
  z-index: 2147483647;
  min-width: 180px;
  max-width: 260px;
  padding: 4px;
  border: 1px solid rgba(15, 23, 42, 0.14);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 16px 40px rgba(15, 23, 42, 0.18);
  pointer-events: auto;
}
html[data-od-edit-mode] [data-od-edit-layer-menu] button {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 26px;
  padding: 5px 8px;
  border: 0;
  border-radius: 4px;
  color: #111827;
  background: transparent;
  font: 500 12px/1.3 Inter, ui-sans-serif, system-ui, sans-serif;
  text-align: left;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
html[data-od-edit-mode] [data-od-edit-layer-name] {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
html[data-od-edit-mode] [data-od-edit-layer-relation-label] {
  margin-left: auto;
  flex: 0 0 auto;
  color: #64748b;
  font-size: 10px;
  font-weight: 650;
}
html[data-od-edit-mode] [data-od-edit-layer-menu] button:hover,
html[data-od-edit-mode] [data-od-edit-layer-menu] button:focus-visible {
  background: rgba(37, 99, 235, 0.1);
  outline: none;
}
html[data-od-edit-mode] [data-od-edit-layer-menu] button[data-od-edit-layer-search-match="true"] {
  background: rgba(37, 99, 235, 0.12);
}
html[data-od-edit-mode] [data-od-edit-layer-menu] button[data-od-edit-layer-search-match="true"] [data-od-edit-layer-name] {
  color: #1d4ed8;
  font-weight: 700;
}
html[data-od-edit-mode] [data-od-edit-layer-menu] button[data-od-edit-layer-selected="true"] {
  color: #1d4ed8;
  background: rgba(37, 99, 235, 0.14);
  box-shadow: inset 0 1px 0 rgba(37, 99, 235, 0.18), inset 0 -1px 0 rgba(37, 99, 235, 0.18);
}
html[data-od-edit-mode] [data-od-edit-layer-menu] button[data-od-edit-layer-range="true"] {
  background: linear-gradient(90deg, rgba(37, 99, 235, 0.5) 0 3px, rgba(37, 99, 235, 0.14) 3px 100%);
}
html[data-od-edit-mode] [data-od-edit-layer-menu] button[data-od-edit-layer-range-edge="start"] {
  box-shadow: inset 0 1px 0 rgba(37, 99, 235, 0.35);
}
html[data-od-edit-mode] [data-od-edit-layer-menu] button[data-od-edit-layer-range-edge="end"] {
  box-shadow: inset 0 -1px 0 rgba(37, 99, 235, 0.35);
}
html[data-od-edit-mode] [data-od-edit-layer-hint] {
  max-width: 252px;
  margin: 3px 4px 2px;
  padding-top: 5px;
  border-top: 1px solid rgba(15, 23, 42, 0.08);
  color: #64748b;
  font: 500 10px/1.3 Inter, ui-sans-serif, system-ui, sans-serif;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
html[data-od-edit-mode] [data-od-edit-layer-hint][data-od-edit-layer-hint-mode="search"] {
  color: #1d4ed8;
}
html[data-od-edit-mode] [data-od-edit-layer-hint][data-od-edit-layer-hint-mode="no-match"] {
  color: #b45309;
}
html[data-od-edit-mode] [data-od-edit-layer-preview] {
  outline: 2px solid #f59e0b !important;
  outline-offset: 6px;
  box-shadow: 0 0 0 4px rgba(245, 158, 11, 0.18);
}
html[data-od-edit-mode] [data-od-edit-selection-badge] {
  position: fixed;
  z-index: 2147483646;
  max-width: min(320px, calc(100vw - 16px));
  padding: 4px 7px;
  border-radius: 999px;
  color: #ffffff;
  background: #2563eb;
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.2);
  font: 600 11px/1.2 Inter, ui-sans-serif, system-ui, sans-serif;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  pointer-events: none;
}
html[data-od-edit-mode] [data-od-edit-marquee] {
  position: fixed;
  z-index: 2147483647;
  pointer-events: none;
  border: 1px solid #2563eb;
  background: rgba(37, 99, 235, 0.12);
  border-radius: 2px;
}
html[data-od-edit-mode] [data-od-edit-measure] {
  position: fixed;
  inset: 0;
  z-index: 2147483647;
  pointer-events: none;
  font: 600 11px/1.2 Inter, ui-sans-serif, system-ui, sans-serif;
}
html[data-od-edit-mode] [data-od-edit-measure-bound] {
  position: fixed;
  border: 1px solid rgba(37, 99, 235, 0.65);
  background: rgba(37, 99, 235, 0.05);
}
html[data-od-edit-mode] [data-od-edit-measure-line] {
  position: fixed;
  background: #2563eb;
}
html[data-od-edit-mode] [data-od-edit-measure-label] {
  position: fixed;
  transform: translate(-50%, -50%);
  padding: 2px 5px;
  border-radius: 999px;
  color: #ffffff;
  background: #2563eb;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.22);
}
html[data-od-edit-mode] [data-od-edit-snap-guide] {
  position: fixed;
  inset: 0;
  z-index: 2147483646;
  pointer-events: none;
}
html[data-od-edit-mode] [data-od-edit-snap-line] {
  position: fixed;
  background: #2563eb;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.65);
}
html[data-od-edit-mode] [data-od-edit-snap-line="vertical"] {
  width: 1px;
}
html[data-od-edit-mode] [data-od-edit-snap-line="horizontal"] {
  height: 1px;
}
html[data-od-edit-mode] [data-od-edit-snap-label] {
  position: fixed;
  padding: 2px 5px;
  border-radius: 999px;
  color: #ffffff;
  background: #2563eb;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.22);
  font: 600 10px/1.2 Inter, ui-sans-serif, system-ui, sans-serif;
}
html[data-od-edit-mode] [data-od-edit-snap-label="vertical"] {
  transform: translate(6px, -50%);
}
html[data-od-edit-mode] [data-od-edit-snap-label="horizontal"] {
  transform: translate(0, 6px);
}
</style>`;
}
