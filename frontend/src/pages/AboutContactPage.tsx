import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, Phone, ExternalLink } from 'lucide-react';
import { api } from '../services/api';
import { StoreInfo } from '../types';

export const AboutContactPage: React.FC<{ mode: 'about' | 'contact' }> = ({ mode }) => {
  const [info, setInfo] = useState<StoreInfo | null>(null);

  useEffect(() => {
    api.getStoreInfo().then(setInfo);
  }, []);

  const whatsappUrl = info
    ? `https://wa.me/${info.whatsapp_number.replace(/\D/g, '')}?text=${encodeURIComponent(
        'Olá! Vim pelo site da Cardare TCG Shop.'
      )}`
    : '#';

  if (mode === 'about') {
    const highlights = (info?.owner_highlights || 'Atendimento próximo\nCuradoria de cartas e colecionáveis\nComunidade Pokémon TCG')
      .split('\n').map((item) => item.trim()).filter(Boolean);
    return (
      <div className="wrap about-page">
        <section className="about-hero">
          <div className="eyebrow">Quem somos · Valparaíso de Goiás, GO</div>
          <h1>{info?.about_heading || 'Uma loja feita por quem ama Pokémon TCG.'}</h1>
          <p>{info?.about_intro || 'A Cardare TCG Shop aproxima jogadores e colecionadores por meio de cartas, produtos e boas experiências.'}</p>
          <div className="about-hero-actions">
            <Link to="/catalogo" className="primary">Explorar catálogo <span>→</span></Link>
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="ghost"><Phone size={15} /> Falar com a loja</a>
          </div>
          <div className="about-location-chip"><MapPin size={16} /> Valparaíso de Goiás · Goiás · Brasil</div>
        </section>

        <section className="about-story-grid">
          <article className="about-story-card">
            <div className="eyebrow">Nossa história</div>
            <h2>O universo Pokémon TCG, mais perto de você.</h2>
            <p>{info?.about_story || 'Estamos em Valparaíso de Goiás, Goiás, e queremos construir um espaço de confiança para encontrar cartas, descobrir novidades, fortalecer coleções e compartilhar a paixão pelo jogo.'}</p>
          </article>
          <aside className="about-values-card">
            <div className="eyebrow">O que move a Cardare</div>
            <div className="about-value"><span>01</span><div><strong>Paixão pelo jogo</strong><small>Cartas, estratégia e colecionismo.</small></div></div>
            <div className="about-value"><span>02</span><div><strong>Transparência</strong><small>Descrição clara da condição de cada item.</small></div></div>
            <div className="about-value"><span>03</span><div><strong>Comunidade</strong><small>Atendimento próximo para jogadores e colecionadores.</small></div></div>
          </aside>
        </section>

        <section className="owner-section">
          <div className="owner-section-heading">
            <div className="eyebrow">Quem está por trás</div>
            <h2>Uma loja construída por pessoas.</h2>
            <p>Conheça o proprietário e a história por trás da Cardare TCG Shop.</p>
          </div>
          <div className="owner-profile-card">
            <div className="owner-photo-frame">
              {info?.owner_photo_url ? (
                <img src={info.owner_photo_url} alt={info.owner_name ? `Foto de ${info.owner_name}` : 'Foto do proprietário da Cardare'} />
              ) : (
                <div className="owner-photo-placeholder"><div className="owner-photo-icon">＋</div><strong>Foto do proprietário</strong><small>Imagem a adicionar no painel administrativo</small></div>
              )}
            </div>
            <div className="owner-profile-copy">
              <div className="eyebrow">Fundador / equipe Cardare</div>
              <h3>{info?.owner_name || 'Nome do proprietário'}</h3>
              <strong className="owner-role">{info?.owner_role || 'Proprietário'}</strong>
              <p>{info?.owner_bio || 'Este espaço está reservado para apresentar o fundador da Cardare, sua história, experiência com Pokémon TCG e o que inspirou a criação da loja.'}</p>
              <div className="owner-highlights">{highlights.map((item, index) => <span key={`${item}-${index}`}>{item}</span>)}</div>
              {info?.owner_quote && <blockquote>“{info.owner_quote}”</blockquote>}
            </div>
          </div>
        </section>

        <section className="about-contact-strip">
          <div><div className="eyebrow">Nossa localização</div><h2>Estamos em Valparaíso de Goiás.</h2><p>{info?.address_line || 'Valparaíso de Goiás - GO'}{info?.opening_hours ? ` · ${info.opening_hours}` : ''}</p></div>
          {info?.maps_url && <a href={info.maps_url} target="_blank" rel="noreferrer" className="secondary"><MapPin size={15} /> Ver localização <ExternalLink size={14} /></a>}
        </section>
      </div>
    );
  }

  return (
    <div className="wrap" style={{ paddingBottom: 60 }}>
      <div className="page-head">
        <div className="eyebrow">Atendimento & Localização</div>
        <h1>Como chegar e falar com a Cardare.</h1>
        <p>Atendimento em Valparaíso de Goiás — para quem joga, coleciona e troca experiências.</p>
      </div>
      <div className="admin-grid-2" style={{ marginTop: 20 }}>
        <div className="admin-card">
          <h3>Fale com a {info?.store_name || 'Cardare TCG Shop'}</h3>
          <p className="muted" style={{ fontSize: 13, lineHeight: 1.8 }}>Nossa equipe pode ajudar com dúvidas sobre cartas, pedidos, disponibilidade e formas de entrega.</p>
          <a href={whatsappUrl} target="_blank" rel="noreferrer" className="secondary small-btn"><Phone size={15} /> Chamar no WhatsApp</a>
          <p style={{ fontSize: 13, marginTop: 14 }}><strong>Contato:</strong> {info?.whatsapp_display} · {info?.instagram_handle} · {info?.contact_email}</p>
        </div>
        <div className="admin-card">
          <h3>Endereço, Acesso e Horários</h3>
          <p style={{ fontSize: 13, lineHeight: 1.8 }}><MapPin size={15} style={{ verticalAlign: 'middle' }} /> <strong>Endereço:</strong> {info?.address_line || 'Valparaíso de Goiás - GO'}</p>
          <div className="role-note"><strong>Instruções de acesso:</strong><br />{info?.access_instructions || 'Entre em contato para confirmar os detalhes de retirada.'}</div>
          <p style={{ fontSize: 13, lineHeight: 1.8 }}><Clock size={15} style={{ verticalAlign: 'middle' }} /> <strong>Horário:</strong> {info?.opening_hours || 'A confirmar'}</p>
          {info?.maps_url && <a href={info.maps_url} target="_blank" rel="noreferrer" className="ghost small-btn">Abrir rota no Google Maps <ExternalLink size={14} /></a>}
        </div>
      </div>
    </div>
  );
};
