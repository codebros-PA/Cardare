import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Search } from 'lucide-react';
import { api } from '../services/api';
import { Category, Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { CatalogFilters, FilterSidebarAndSheet } from '../components/FilterBottomSheet';

export const CatalogPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [queryInput, setQueryInput] = useState(searchParams.get('q') || '');
  const [debouncedQuery, setDebouncedQuery] = useState(searchParams.get('q') || '');
  const [sort, setSort] = useState('featured');
  const [filters, setFilters] = useState<CatalogFilters>({
    category: searchParams.get('category') || '',
    condition: '',
    language: '',
    finish: '',
    in_stock: false,
    promo_only: false,
  });

  useEffect(() => {
    api.getCategories().then(setCategories);
  }, []);

  useEffect(() => {
    const qParam = searchParams.get('q') || '';
    const catParam = searchParams.get('category') || '';
    setQueryInput(qParam);
    setDebouncedQuery(qParam);
    setFilters((prev) => ({ ...prev, category: catParam }));
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(queryInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [queryInput]);

  useEffect(() => {
    setLoading(true);
    api
      .getProducts({
        q: debouncedQuery,
        category: filters.category,
        condition: filters.condition,
        language: filters.language,
        finish: filters.finish,
        in_stock: filters.in_stock,
        promo_only: filters.promo_only,
        sort,
        page,
        page_size: 12,
      })
      .then((res) => {
        setProducts(res.items);
        setTotal(res.total);
        setTotalPages(res.total_pages);
      })
      .finally(() => setLoading(false));
  }, [debouncedQuery, filters, sort, page]);

  const clearAll = () => {
    setQueryInput('');
    setDebouncedQuery('');
    setSort('featured');
    setPage(1);
    setFilters({
      category: '',
      condition: '',
      language: '',
      finish: '',
      in_stock: false,
      promo_only: false,
    });
    setSearchParams({});
  };

  const activeFilterCount = [
    filters.category,
    filters.condition,
    filters.language,
    filters.finish,
    filters.in_stock ? '1' : '',
    filters.promo_only ? '1' : '',
  ].filter(Boolean).length;

  return (
    <div className="wrap">
      <div className="page-head">
        <div className="eyebrow">Loja online</div>
        <h1>Catálogo de produtos</h1>
        <p>Busque por nome, coleção, número da carta (#125/197) ou código SKU.</p>
      </div>

      <div className="catalog-searchbar">
        <label className="search-box">
          <Search size={17} />
          <input
            type="search"
            placeholder="Ex.: Charizard, 125/197, Booster, Deck Box..."
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
          />
        </label>

        <button
          type="button"
          className="ghost mobile-filter-btn"
          onClick={() => setMobileFilterOpen(true)}
        >
          <SlidersHorizontal size={16} />
          Filtrar {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
        </button>

        <select
          className="select"
          aria-label="Ordenar resultados"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
        >
          <option value="featured">Em destaque</option>
          <option value="newest">Mais recentes</option>
          <option value="price_asc">Menor preço</option>
          <option value="price_desc">Maior preço</option>
          <option value="az">Nome A–Z</option>
        </select>
      </div>

      <div className="filter-row" role="tablist" aria-label="Categorias rápidas">
        <button
          type="button"
          className={`filter-chip ${filters.category === '' ? 'active' : ''}`}
          onClick={() => {
            setFilters({ ...filters, category: '' });
            setPage(1);
          }}
        >
          Todos
        </button>
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`filter-chip ${filters.category === c.slug ? 'active' : ''}`}
            onClick={() => {
              setFilters({ ...filters, category: c.slug });
              setPage(1);
            }}
          >
            {c.name}
          </button>
        ))}
      </div>

      {activeFilterCount > 0 && (
        <div className="applied-row">
          <span>Filtros ativos:</span>
          {filters.category && <span className="applied-chip">{filters.category}</span>}
          {filters.condition && <span className="applied-chip">{filters.condition}</span>}
          {filters.language && <span className="applied-chip">{filters.language}</span>}
          {filters.finish && <span className="applied-chip">{filters.finish}</span>}
          {filters.in_stock && <span className="applied-chip">Em estoque</span>}
          {filters.promo_only && <span className="applied-chip">Promoção</span>}
          <button type="button" className="text-link" onClick={clearAll}>
            Limpar filtros
          </button>
        </div>
      )}

      <div className="catalog-layout">
        <FilterSidebarAndSheet
          categories={categories}
          filters={filters}
          onChange={(next) => {
            setFilters(next);
            setPage(1);
          }}
          onClear={clearAll}
          mobileOpen={mobileFilterOpen}
          onCloseMobile={() => setMobileFilterOpen(false)}
        />

        <div>
          <div className="catalog-results-head">
            <span>{total} produto(s) encontrado(s)</span>
            <span>
              Página {page} de {totalPages}
            </span>
          </div>

          {loading ? (
            <div className="empty-state">Buscando produtos no catálogo...</div>
          ) : products.length === 0 ? (
            <div className="empty-state">
              <strong>Nenhum produto encontrado</strong>
              <p>Tente remover alguns filtros ou buscar por outro termo.</p>
              <button type="button" className="primary small-btn" onClick={clearAll}>
                Limpar filtros
              </button>
            </div>
          ) : (
            <>
              <div className="product-grid">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="pagination-row">
                  <button
                    type="button"
                    className="ghost small-btn"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    ← Anterior
                  </button>
                  <span>
                    Página {page} de {totalPages}
                  </span>
                  <button
                    type="button"
                    className="ghost small-btn"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Próxima →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
