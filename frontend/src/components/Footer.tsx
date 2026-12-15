import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <div className="footer-brand">CARDARE TCG SHOP</div>
            <p>
              Jogos e colecionáveis em Valparaíso de Goiás — GO.
              <br />
              Cartas avulsas conferidas, produtos lacrados e acessórios.
            </p>
          </div>
          <div>
            <h4>Explore</h4>
            <Link to="/catalogo">Catálogo completo</Link>
            <Link to="/sobre">Sobre a loja</Link>
            <Link to="/contato">Contato e Como chegar</Link>
          </div>
          <div>
            <h4>Políticas e Conformidade</h4>
            <Link to="/privacidade">Política de Privacidade (LGPD)</Link>
            <Link to="/termos">Termos de Uso e Compra</Link>
            <Link to="/entrega">Entrega e Retirada</Link>
            <Link to="/trocas">Trocas e Devoluções</Link>
          </div>
          <div>
            <h4>Minha conta</h4>
            <Link to="/login">Entrar / Criar conta</Link>
            <Link to="/minha-conta">Meus pedidos</Link>
            <Link to="/minha-conta?tab=chat">Conversar com a loja</Link>
          </div>
        </div>
        <div className="copyright">
          © 2026 Cardare TCG Shop. Todos os direitos reservados. Dados comerciais sujeitos à confirmação do proprietário.
        </div>
      </div>
    </footer>
  );
};
