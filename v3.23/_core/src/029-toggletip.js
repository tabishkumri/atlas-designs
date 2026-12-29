// ==========================================================================
// Component: toggletip (Atlas.overlays)
// ==========================================================================
// Toggletip: a button that opens a short status message. For content touch users need (a tooltip is hover/focus only).

const init$S = enhancer('.atlas-toggletip', (root) => {
  const trigger = root.querySelector('.atlas-toggletip__trigger');
  const content = root.querySelector('.atlas-toggletip__content');
  if (!trigger || !content) return undefined;
  content.id ||= `${trigger.id || 'atlas-toggletip'}-content`;
  trigger.setAttribute('data-atlas-popover', content.id);
  if (!trigger.hasAttribute('popovertarget')) trigger.setAttribute('popovertarget', content.id);
  if (!content.hasAttribute('popover')) content.setAttribute('popover', 'auto');
  if (!content.hasAttribute('role')) content.setAttribute('role', 'status');
  return setupPopover(content, {
    triggers: () => [trigger],
    // Re-write the text while visible so the live region (role=status) announces it, even on repeat opens.
    onOpen: (el) => {
      if (el.children.length) return;
      const text = el.textContent;
      el.textContent = '';
      requestAnimationFrame(() => { el.textContent = text; });
    },
  });
});

