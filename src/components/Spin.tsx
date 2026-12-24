import React from 'react';

/** Loading overlay for the editor container. */
export const Spin = React.memo(function Spin() {
  return (
    <div className="rich-editor-spin" role="status" aria-live="polite">
      <span className="rich-editor-spin-indicator" />
    </div>
  );
});
