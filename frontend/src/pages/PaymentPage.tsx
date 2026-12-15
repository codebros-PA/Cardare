import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Clock3, Copy, CreditCard, ExternalLink, QrCode, ShieldCheck } from 'lucide-react';
import { api, formatBRL } from '../services/api';
import { ManualPayment } from '../types';
import { useToast } from '../context/ToastContext';

export const PaymentPage: React.FC = () => {
  const { orderCode = '' } = useParams();
  const { showToast } = useToast();
  const [data, setData] = useState<Awaited<ReturnType<typeof api.getMyManualPayment>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const result = await api.getMyManualPayment(orderCode);
      setData(result);
      setAmount((result.total_cents / 100).toFixed(2));
    } catch (err: any) {
      showToast(err.message || 'Não foi possível carregar o pagamento.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [orderCode]);

  const intent = useMemo(() => data?.payments.find((p) => p.kind === 'intent'), [data]);
  const links = useMemo(() => data?.payments.filter((p) => p.kind === 'payment_link' && p.status === 'link_sent') || [], [data]);
  const sentProof = intent?.status === 'proof_submitted';
  const paid = data?.payment_status === 'approved';

  const copyPix = async () => {
    if (!data?.settings.pix_key) return;
    try {
      await navigator.clipboard.writeText(data.settings.pix_key);
      showToast('Chave Pix copiada.');
    } catch {
      showToast('Copie a chave Pix manualmente.');
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cents = Math.round(Number(amount.replace(',', '.')) * 100);
    if (!Number.isFinite(cents) || cents < 1 || !reference.trim()) {
      showToast('Informe o valor pago e a referência da transação.');
      return;
    }
    setSubmitting(true);
    try {
      await api.submitManualPaymentProof({
        order_code: orderCode,
        amount_cents: cents,
        proof_reference: reference.trim(),
        customer_note: note.trim(),
      });
      showToast('Comprovante enviado. A loja fará a conferência.');
      await load();
    } catch (err: any) {
      showToast(err.message || 'Não foi possível enviar a confirmação.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="wrap" style={{ padding: '50px 0' }}>Carregando instruções de pagamento...</div>;
  if (!data) return <div className="wrap" style={{ padding: '50px 0' }}><div className="empty-state">Não foi possível encontrar este pedido.</div></div>;

  return (
    <div className="wrap" style={{ maxWidth: 760, padding: '28px 0 70px' }}>
      <div className="page-head">
        <div className="eyebrow">Pagamento manual · Cardare</div>
        <h1>Pedido {orderCode}</h1>
        <p>Valor do pedido: <b>{formatBRL(data.total_cents)}</b></p>
      </div>

      {paid ? (
        <div className="admin-card" style={{ marginTop: 18 }}>
          <CheckCircle2 size={30} color="#23845b" />
          <h2>Pagamento conferido!</h2>
          <p>A Cardare confirmou o recebimento. Seu pedido já pode seguir para preparação.</p>
          <Link className="primary" to="/minha-conta">Acompanhar meu pedido</Link>
        </div>
      ) : (
        <>
          {intent?.method === 'pix' && (
            <div className="admin-card" style={{ marginTop: 18 }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}><QrCode size={25} /><div><h2 style={{ margin: 0 }}>Pague com Pix</h2><small className="muted">Confira os dados do recebedor antes de transferir.</small></div></div>
              <div className="checkout-totals" style={{ marginTop: 18 }}>
                <div><span>Chave Pix</span><b style={{ overflowWrap: 'anywhere' }}>{data.settings.pix_key || 'A loja ainda não cadastrou a chave Pix.'}</b></div>
                <div><span>Tipo de chave</span><b>{data.settings.pix_key_type || '—'}</b></div>
                <div><span>Recebedor</span><b>{data.settings.beneficiary_name || '—'}</b></div>
                <div><span>Instituição</span><b>{data.settings.bank_name || '—'}</b></div>
              </div>
              <button type="button" className="secondary" onClick={copyPix} disabled={!data.settings.pix_key}><Copy size={16} /> Copiar chave Pix</button>
              {data.settings.pix_instructions && <p className="role-note">{data.settings.pix_instructions}</p>}
            </div>
          )}

          {intent?.method === 'card_link' && (
            <div className="admin-card" style={{ marginTop: 18 }}>
              <CreditCard size={26} /><h2>Pagamento por cartão</h2>
              <p>A Cardare enviará um link de pagamento no chat do seu pedido. Abra o link recebido, conclua por lá e depois volte para enviar a referência da transação.</p>
            </div>
          )}

          {links.length > 0 && (
            <div className="admin-card" style={{ marginTop: 14 }}>
              <h3>Link enviado pela loja</h3>
              {links.map((p: ManualPayment) => <p key={p.id}><a href={p.external_url} target="_blank" rel="noreferrer" className="text-link">Abrir link de pagamento <ExternalLink size={14} style={{ verticalAlign: 'middle' }} /></a></p>)}
            </div>
          )}

          <div className="admin-card" style={{ marginTop: 14 }}>
            {sentProof ? (
              <>
                <Clock3 size={28} color="#b7791f" /><h2>Confirmação enviada</h2>
                <p>Seu envio está aguardando a conferência manual da loja. O pedido não será marcado como pago apenas pelo envio da informação.</p>
                <div className="role-note">Referência informada: <b>{intent?.proof_reference}</b><br />Valor informado: <b>{formatBRL(intent?.amount_cents || 0)}</b></div>
                <button className="ghost" type="button" onClick={load}>Atualizar status</button>
              </>
            ) : (
              <>
                <h2>Já realizou o pagamento?</h2>
                <p className="muted" style={{ fontSize: 12 }}>Informe o valor e uma referência da transação (por exemplo: ID da transação ou final identificador exibido no aplicativo bancário). Não envie senha, token ou dados completos do cartão.</p>
                <form onSubmit={submit}>
                  <label className="field"><span>Valor pago (R$)</span><input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="0,00" required /></label>
                  <label className="field"><span>Referência / identificação da transação</span><input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={180} required placeholder="Ex.: ID da transação Pix" /></label>
                  <label className="field"><span>Observação (opcional)</span><textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Data e horário aproximado, nome do pagador..." /></label>
                  <div className="role-note"><ShieldCheck size={15} style={{ verticalAlign: 'middle' }} /> O comprovante é uma declaração do cliente, não uma confirmação bancária. A loja verifica a entrada no próprio banco antes de aprovar.</div>
                  <button className="primary full-width" type="submit" disabled={submitting}>{submitting ? 'Enviando...' : 'Enviar para conferência'}</button>
                </form>
              </>
            )}
          </div>
        </>
      )}
      <p style={{ marginTop: 16, textAlign: 'center' }}><Link to="/minha-conta" className="text-link">Voltar para minha conta</Link></p>
    </div>
  );
};
