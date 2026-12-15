import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { StoreInfo } from '../types';

export const LegalPage: React.FC<{
  docType: 'privacidade' | 'termos' | 'entrega' | 'trocas';
}> = ({ docType }) => {
  const [info, setInfo] = useState<StoreInfo | null>(null);

  useEffect(() => {
    api.getStoreInfo().then(setInfo);
  }, []);

  const titles = {
    privacidade: 'Política de Privacidade (LGPD — Lei nº 13.709/2018)',
    termos: 'Termos de Uso e Compra (Decreto nº 7.962/2013)',
    entrega: 'Política de Entrega e Retirada na Loja',
    trocas: 'Política de Troca, Devolução e Direito de Arrependimento',
  };

  return (
    <div className="wrap" style={{ paddingBottom: 60 }}>
      <div className="page-head">
        <div className="eyebrow">Informações Institucionais</div>
        <h1>{titles[docType]}</h1>
        <p>Documento base — revisar e validar dados comerciais com o proprietário antes da publicação definitiva.</p>
      </div>

      <div className="admin-card" style={{ marginTop: 18, lineHeight: 1.8, fontSize: 13 }}>
        <div className="role-note">
          <strong>Identificação do Fornecedor:</strong> {info?.store_name || 'Cardare TCG Shop'} — Razão Social:{' '}
          {info?.legal_name} — CNPJ: {info?.cnpj} — Endereço: {info?.address_line} — Contato:{' '}
          {info?.contact_email} / {info?.whatsapp_display}.
        </div>

        {docType === 'privacidade' && (
          <>
            <p>
              1. <strong>Coleta de Dados:</strong> Coletamos apenas os dados estritamente necessários para cadastro, autenticação, processamento de pedidos, entrega e atendimento ao cliente (nome, e-mail, telefone e endereço de entrega quando aplicável).
            </p>
            <p>
              2. <strong>Pagamentos:</strong> O site não coleta dados de cartão. Quando a loja disponibiliza um link de cartão, o pagamento acontece fora do site, no serviço escolhido pela própria loja. No Pix, o cliente vê a chave cadastrada pela loja e a confirmação do pedido ocorre somente após conferência manual do recebimento no banco.
            </p>
            <p>
              3. <strong>Direitos do Titular (LGPD):</strong> Você pode solicitar acesso, correção ou exclusão de seus dados pessoais pelo canal {info?.contact_email}.
            </p>
          </>
        )}

        {docType === 'termos' && (
          <>
            <p>
              1. <strong>Disponibilidade e Estoque:</strong> Todos os produtos anunciados possuem estoque controlado. Ao iniciar o pagamento, o item é reservado temporariamente por 30 minutos.
            </p>
            <p>
              2. <strong>Condição das Cartas Avulsas:</strong> As cartas seguem a classificação informada no anúncio (Near Mint, Excellent, Lightly Played, Moderately Played) e o idioma especificado antes da compra.
            </p>
            <p>
              3. <strong>Códigos Digitais:</strong> Enviados manualmente pela equipe no chat do pedido após a confirmação manual do recebimento pela loja.
            </p>
          </>
        )}

        {docType === 'entrega' && (
          <>
            <p>
              1. <strong>Retirada na Loja:</strong> {info?.pickup_instructions}
            </p>
            <p>
              2. <strong>Entrega Local e Envio Nacional:</strong> Os prazos e valores são exibidos transparentemente no checkout antes da conclusão do pagamento.
            </p>
          </>
        )}

        {docType === 'trocas' && (
          <>
            <p>
              1. <strong>Direito de Arrependimento (Art. 49 do CDC):</strong> Para compras realizadas online, o cliente pode solicitar desistência em até 7 (sete) dias corridos após o recebimento, desde que produtos lacrados permaneçam com lacre original intacto e cartas avulsas retornem no mesmo estado de conservação entregue.
            </p>
            <p>
              2. <strong>Avarias ou Divergência:</strong> Caso o item recebido divirja do anúncio, entre em contato imediatamente pelo chat do pedido ou WhatsApp {info?.whatsapp_display}.
            </p>
          </>
        )}
      </div>
    </div>
  );
};
