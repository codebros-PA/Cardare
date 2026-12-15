import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles, ShieldCheck, MessageCircle, MapPin } from 'lucide-react';
import { api } from '../services/api';
import { Category, Product } from '../types';
import { HeroMascot } from '../components/MascotSvg';
import { ProductCard } from '../components/ProductCard';

export const HomePage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [recent, setRecent] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.getCategories(),
      api.getProducts({ featured_only: true, page_size: 4 }),
      api.getProducts({ sort: 'newest', page_size: 4 }),
    ])
      .then(([cats, featRes, recRes]) => {
        setCategories(cats);
        setFeatured(featRes.items);
        setRecent(recRes.items);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="wrap">
      <section className="hero">
        <div className="hero-copy">
          <span className="hero-badge">
            <Sparkles size={14} /> O universo Pokémon TCG perto de você
          </span>
          <h1>Encontre sua próxima carta favorita.</h1>
          <p>
            Cartas avulsas conferidas, produtos lacrados, decks e acessórios para jogadores e colecionadores.
          </p>
          <div className="hero-ctas">
            <Link to="/catalogo" className="primary">
              Ver catálogo <ArrowRight size={17} />
            </Link>
            <Link to="/sobre" className="outline">
              Conheça a Cardare
            </Link>
          </div>
          <div className="hero-trust">
            <span>
              <ShieldCheck size={14} /> Estoque real conferido
            </span>
            <span>
              <MessageCircle size={14} /> Chat direto com a loja
            </span>
            <span>
              <MapPin size={14} /> Valparaíso de Goiás
            </span>
          </div>
        </div>

        <div className="hero-art">
          <div className="orb one" />
          <div className="orb two" />
          <span className="hero-star a">✦</span>
          <span className="hero-star b">✧</span>
          <span className="hero-star c">✦</span>
          <HeroMascot />
          <div className="float-card">
            <div className="card-art">✦</div>
          </div>
        </div>
      </section>

      <section className="benefits" aria-label="Diferenciais da loja">
        <div className="benefit">
          <span className="benefit-icon">🃏</span>
          <div>
            <strong>Cartas avulsas</strong>
            <small>Condição e idioma explícitos</small>
          </div>
        </div>
        <div className="benefit">
          <span className="benefit-icon">📦</span>
          <div>
            <strong>Produtos lacrados</strong>
            <small>Boosters, ETBs e coleções</small>
          </div>
        </div>
        <div className="benefit">
          <span className="benefit-icon">💳</span>
          <div>
            <strong>Pix e Cartão</strong>
            <small>Pix ou link de cartão</small>
          </div>
        </div>
        <div className="benefit">
          <span className="benefit-icon">📍</span>
          <div>
            <strong>Retirada ou Entrega</strong>
            <small>Valparaíso de Goiás e envio</small>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <div className="eyebrow">Encontre do seu jeito</div>
            <h2>Explore por categoria</h2>
            <p>De uma single específica ao próximo selado da sua coleção.</p>
          </div>
          <Link to="/catalogo" className="text-link">
            Ver catálogo completo →
          </Link>
        </div>

        <div className="category-grid">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="category-tile"
              onClick={() => navigate(`/catalogo?category=${cat.slug}`)}
            >
              <span className="category-icon">{cat.icon}</span>
              <span>
                <strong>{cat.name}</strong>
                <small>{cat.subtitle}</small>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <div className="eyebrow">Escolhas da Cardare</div>
            <h2>Em destaque</h2>
            <p>Seleção especial da equipe com disponibilidade atualizada.</p>
          </div>
          <Link to="/catalogo" className="text-link">
            Ver todos →
          </Link>
        </div>

        {loading ? (
          <div className="loading-grid">Carregando destaques...</div>
        ) : (
          <div className="product-grid">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="promo-band">
          <div>
            <h2>Seu próximo deck começa aqui.</h2>
            <p>Pesquise por nome da carta, número ou coleção e garanta sua reserva.</p>
          </div>
          <Link to="/catalogo" className="secondary">
            Explorar produtos →
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <div className="eyebrow">Recém-chegados</div>
            <h2>Novidades no catálogo</h2>
            <p>Últimos itens cadastrados e verificados pela loja.</p>
          </div>
        </div>
        <div className="product-grid">
          {recent.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  );
};
