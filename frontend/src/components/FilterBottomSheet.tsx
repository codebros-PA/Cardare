import React from 'react';
import { X } from 'lucide-react';
import { Category } from '../types';

export interface CatalogFilters {
  category: string;
  condition: string;
  language: string;
  finish: string;
  in_stock: boolean;
  promo_only: boolean;
}

interface FilterProps {
  categories: Category[];
  filters: CatalogFilters;
  onChange: (next: CatalogFilters) => void;
  onClear: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const FilterSidebarAndSheet: React.FC<FilterProps> = ({
  categories,
  filters,
  onChange,
  onClear,
  mobileOpen,
  onCloseMobile,
}) => {
  const isSingleCardCategory =
    filters.category === 'cartas-avulsas' || filters.category === '';

  const content = (
    <div className="filter-panel-inner">
      <div className="filter-group">
        <strong>Categoria</strong>
        <label>
          <input
            type="radio"
            name="cat"
            checked={filters.category === ''}
            onChange={() => onChange({ ...filters, category: '' })}
          />
          Todas as categorias
        </label>
        {categories.map((c) => (
          <label key={c.id}>
            <input
              type="radio"
              name="cat"
              checked={filters.category === c.slug}
              onChange={() => onChange({ ...filters, category: c.slug })}
            />
            {c.name}
          </label>
        ))}
      </div>

      {isSingleCardCategory && (
        <>
          <div className="filter-group">
            <strong>Condição da carta</strong>
            {['', 'Near Mint', 'Excellent', 'Lightly Played', 'Moderately Played'].map((cond) => (
              <label key={cond || 'all'}>
                <input
                  type="radio"
                  name="cond"
                  checked={filters.condition === cond}
                  onChange={() => onChange({ ...filters, condition: cond })}
                />
                {cond || 'Todas'}
              </label>
            ))}
          </div>

          <div className="filter-group">
            <strong>Idioma</strong>
            {['', 'Português', 'Inglês', 'Japonês'].map((lang) => (
              <label key={lang || 'all'}>
                <input
                  type="radio"
                  name="lang"
                  checked={filters.language === lang}
                  onChange={() => onChange({ ...filters, language: lang })}
                />
                {lang || 'Todos'}
              </label>
            ))}
          </div>

          <div className="filter-group">
            <strong>Acabamento</strong>
            {['', 'Normal', 'Holo Foil', 'Reverse Holo', 'Full Art', 'Texturizada'].map((fin) => (
              <label key={fin || 'all'}>
                <input
                  type="radio"
                  name="fin"
                  checked={filters.finish === fin}
                  onChange={() => onChange({ ...filters, finish: fin })}
                />
                {fin || 'Todos'}
              </label>
            ))}
          </div>
        </>
      )}

      <div className="filter-group">
        <strong>Disponibilidade</strong>
        <label>
          <input
            type="checkbox"
            checked={filters.in_stock}
            onChange={(e) => onChange({ ...filters, in_stock: e.target.checked })}
          />
          Somente em estoque
        </label>
        <label>
          <input
            type="checkbox"
            checked={filters.promo_only}
            onChange={(e) => onChange({ ...filters, promo_only: e.target.checked })}
          />
          Em promoção
        </label>
      </div>
    </div>
  );

  return (
    <>
      <aside className="filter-sidebar" aria-label="Filtros do catálogo">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <h3 style={{ margin: 0 }}>Refinar busca</h3>
          <button type="button" className="text-link" onClick={onClear}>
            Limpar
          </button>
        </div>
        {content}
      </aside>

      {mobileOpen && (
        <div
          className="bottom-sheet-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Filtrar produtos"
        >
          <div className="bottom-sheet">
            <div className="bottom-sheet-head">
              <h3>Filtrar catálogo</h3>
              <button type="button" className="round-btn" onClick={onCloseMobile} aria-label="Fechar filtros">
                <X size={20} />
              </button>
            </div>
            <div className="bottom-sheet-body">{content}</div>
            <div className="bottom-sheet-actions">
              <button type="button" className="ghost" onClick={onClear}>
                Limpar tudo
              </button>
              <button type="button" className="primary" onClick={onCloseMobile}>
                Aplicar filtros
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
