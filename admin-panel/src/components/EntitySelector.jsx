import './EntitySelector.css';

function EntitySelector({ entities, selectedEntities, onToggle, loading, error }) {
  if (loading) {
    return (
      <div className="entity-selector">
        <h3>📦 Select Entities</h3>
        <div className="entity-selector-loading">
          <div className="spinner">⏳</div>
          <div>Loading entities...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="entity-selector">
      <h3>📦 Select Entities</h3>
      <p className="entity-selector-subtitle">
        Choose which entities to include in the generated frontend.
      </p>

      {error && (
        <div className="entity-selector-error">
          <div>{error}</div>
        </div>
      )}

      {!error && entities.length === 0 && (
        <div className="entity-selector-empty">
          No entities available. Create entities first using the Entity Generator.
        </div>
      )}

      {entities.length > 0 && (
        <div className="entity-selector-grid">
          {entities.map((entity) => {
            const isSelected = selectedEntities.includes(entity.name);
            return (
              <div
                key={entity.name}
                className={`entity-card${isSelected ? ' selected' : ''}`}
                onClick={() => onToggle(entity.name)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggle(entity.name);
                  }
                }}
              >
                <div className="entity-card-checkbox">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggle(entity.name)}
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`Select ${entity.name || 'Sin nombre'}`}
                  />
                </div>
                <div className="entity-card-name">{entity.name || 'Sin nombre'}</div>
                <div className="entity-card-fields">
                  {entity.fieldCount ?? entity.fields?.length ?? 0} fields
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default EntitySelector;
