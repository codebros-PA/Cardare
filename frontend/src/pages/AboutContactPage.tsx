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

  return (
    <div className="wrap" style={{ paddingBottom: 60 }}>
      <div className="page-head">
        <div className="eyebrow">{mode === 'about' ? 'Quem somos' : 'Atendimento & Localização'}</div>
        <h1>
          {mode === 'about'
            ? 'Uma loja feita para quem ama TCG.'
            : 'Como chegar e falar com a Cardare.'}
        </h1>
        <p>
          Especializada em Pokémon TCG em Valparaíso de Goiás — para quem joga, coleciona e troca experiências.
        </p>
      </div>

      <div className="admin-grid-2" style={{ marginTop: 20 }}>
        <div className="admin-card">
          <h3>Sobre a {info?.store_name || 'Cardare TCG Shop'}</h3>
          <p className="muted" style={{ fontSize: 13, lineHeight: 1.8 }}>
            A Cardare TCG Shop nasceu para aproximar jogadores e colecionadores de Pokémon Trading Card Game em Valparaíso de Goiás e em todo o Brasil. Cada carta avulsa passa por conferência individual de condição e idioma antes de entrar no catálogo.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 16 }}>
            <Link to="/catalogo" className="primary small-btn">
              Explorar catálogo →
            </Link>
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="secondary small-btn">
              <Phone size={15} /> Chamar no WhatsApp
            </a>
          </div>
        </div>

        <div className="admin-card">
          <h3>Endereço, Acesso e Horários</h3>
          <p style={{ fontSize: 13, lineHeight: 1.8 }}>
            <MapPin size={15} style={{ verticalAlign: 'middle' }} />{' '}
            <strong>Endereço:</strong> {info?.address_line || 'Valparaíso de Goiás - GO'}
          </p>
          <div className="role-note">
            <strong>Instruções de acesso ao prédio/sala:</strong>
            <br />
            {info?.access_instructions}
          </div>
          <p style={{ fontSize: 13, lineHeight: 1.8 }}>
            <Clock size={15} style={{ verticalAlign: 'middle' }} />{' '}
            <strong>Horário de funcionamento:</strong> {info?.opening_hours}
          </p>
          <p style={{ fontSize: 13 }}>
            <strong>Contato:</strong> {info?.whatsapp_display} · {info?.instagram_handle} ·{' '}
            {info?.contact_email}
          </p>
          {info?.maps_url && (
            <a href={info.maps_url} target="_blank" rel="noreferrer" className="ghost small-btn">
              Abrir rota no Google Maps <ExternalLink size={14} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
