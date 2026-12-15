import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Clock3, Copy, CreditCard, ExternalLink, FileImage, QrCode, ShieldCheck, Timer, RefreshCw } from 'lucide-react';
import { api, formatBRL } from '../services/api';
import { ManualPayment } from '../types';
import { useToast } from '../context/ToastContext';
import { proofFileToDataUrl } from '../utils/image';

const PIX_WINDOW_MS = 30 * 60 * 1000;

export const PaymentPage: React.FC = () => {
  const { orderCode = '' } = useParams();
  const { showToast } = useToast();
  const [data, setData] = useState<Awaited<ReturnType<typeof api.getMyManualPayment>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [proofFileData, setProofFileData] = useState('');
  const [proofFileName, setProofFileName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [now, setNow] = useState(Date.now());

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
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const intent = useMemo(() => data?.payments.find((p) => p.kind === 'intent'), [data]);
  const links = useMemo(() => data?.payments.filter((p) => p.kind === 'payment_link' && p.status === 'link_sent') || [], [data]);
  const sentProof = intent?.status === 'proof_submitted';
  const paid = data?.payment_status === 'approved';
  const pixDeadline = intent?.method === 'pix' ? new Date(intent.created_at).getTime() + PIX_WINDOW_MS : 0;
  const remainingSeconds = pixDeadline ? Math.max(0, Math.floor((pixDeadline - now) / 1000)) : 0;
  const pixExpired = intent?.method === 'pix' && !sentProof && remainingSeconds <= 0;
  const countdown = `${String(Math.floor(remainingSeconds / 60)).padStart(2, '0')}:${String(remainingSeconds % 60).padStart(2, '0')}`;

  const copyPix = async () => {
    if (!data?.settings.pix_key) return;
    try {
      await navigator.clipboard.writeText(data.settings.pix_key);
      showToast('Chave Pix copiada.');
    } catch {
      showToast('Copie a chave Pix manualmente.');
    }
  };

  const renewPix = async () => {
    setRenewing(true);
    try {
      await api.createManualPaymentIntent(orderCode, 'pix');
      await load();
      setNow(Date.now());
      showToast('Novo prazo Pix gerado.');
    } catch (err: any) {
      showToast(err.message || 'Não foi possível gerar outro prazo Pix.');
    } finally {
      setRenewing(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cents = Math.round(Number(amount.replace(',', '.')) * 100);
    if (!Number.isFinite(cents) || cents < 1 || (!reference.trim() && !proofFileData)) {
      showToast('Informe o valor e anexe o comprovante ou a referência da transação.');
      return;
    }
    if (pixExpired) {
      showToast('O prazo Pix venceu. Gere uma nova instrução antes de enviar o comprovante.');
      return;
    }
    setSubmitting(true);
    try {
      await api.submitManualPaymentProof({
        order_code: orderCode,
        amount_cents: cents,
        proof_reference: reference.trim(),
        proof_file_data: proofFileData || undefined,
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
    <div className="wrap payment-page" style={{ maxWidth: 780, padding: '28px 0 70px' }}>
      <div className="page-head">
        <div className="eyebrow">Pagamento seguro · Cardare</div>
        <h1>Pedido {orderCode}</h1>
        <p>Valor do pedido: <b>{formatBRL(data.total_cents)}</b></p>
      </div>

      {paid ? (
        <div className="admin-card payment-success" style={{ marginTop: 18 }}>
          <CheckCircle2 size={34} color="#23845b" />
          <h2>Pagamento conferido!</h2>
          <p>A Cardare confirmou o recebimento. Seu pedido já pode seguir para preparação.</p>
          <Link className="primary" to="/minha-conta">Acompanhar meu pedido</Link>
        </div>
      ) : (
        <>
          {intent?.method === 'pix' && (
            <div className="admin-card payment-method-card" style={{ marginTop: 18 }}>
              <div className="payment-section-title"><span className="payment-icon"><QrCode size={23} /></span><div><h2>Pague com Pix</h2><small>Use a chave cadastrada pela Cardare e envie seu comprovante abaixo.</small></div></div>
              <div className={`pix-timer ${pixExpired ? 'expired' : ''}`}>
                <Timer size={19} />
                <div><small>{pixExpired ? 'Prazo encerrado' : 'Tempo para concluir o Pix'}</small><strong>{pixExpired ? '00:00' : countdown}</strong></div>
                <span>{pixExpired ? 'Gere uma nova instrução' : 'Limite de 30 minutos'}</span>
              </div>
              {pixExpired ? (
                <button type="button" className="primary full-width" onClick={renewPix} disabled={renewing}><RefreshCw size={16} /> {renewing ? 'Gerando...' : 'Gerar novo prazo Pix'}</button>
              ) : (
                <>
                  <div className="pix-details-grid">
                    <div><small>Chave Pix</small><b className="pix-key">{data.settings.pix_key || 'A loja ainda não cadastrou a chave Pix.'}</b></div>
                    <div><small>Tipo de chave</small><b>{data.settings.pix_key_type || '—'}</b></div>
                    <div><small>Recebedor</small><b>{data.settings.beneficiary_name || '—'}</b></div>
                    <div><small>Instituição</small><b>{data.settings.bank_name || '—'}</b></div>
                  </div>
                  <button type="button" className="secondary" onClick={copyPix} disabled={!data.settings.pix_key}><Copy size={16} /> Copiar chave Pix</button>
                  {data.settings.pix_instructions && <p className="role-note">{data.settings.pix_instructions}</p>}
                </>
              )}
            </div>
          )}

          {intent?.method === 'card_on_delivery' && (
            <div className="admin-card card-handoff-card" style={{ marginTop: 18 }}>
              <div className="payment-section-title"><span className="payment-icon"><CreditCard size={23} /></span><div><h2>Cartão na entrega ou retirada</h2><small>Você não precisa pagar agora pelo site.</small></div></div>
              <p>O pagamento será feito com cartão na maquininha da loja, no momento em que receber o pedido ou buscar sua carta em Valparaíso de Goiás. Não informe número, validade ou código de segurança do cartão neste site.</p>
              <div className="role-note"><ShieldCheck size={16} /> A loja confirma o pagamento após concluir a cobrança presencial. O status do pedido continuará aguardando até a conferência da equipe.</div>
            </div>
          )}

          {links.length > 0 && (
            <div className="admin-card" style={{ marginTop: 14 }}>
              <h3>Link enviado pela loja</h3>
              {links.map((p: ManualPayment) => <p key={p.id}><a href={p.external_url} target="_blank" rel="noreferrer" className="text-link">Abrir link de pagamento <ExternalLink size={14} style={{ verticalAlign: 'middle' }} /></a></p>)}
            </div>
          )}

          {intent?.method === 'pix' && <div className="admin-card proof-upload-card" style={{ marginTop: 14 }}>
            {sentProof ? (
              <>
                <Clock3 size={28} color="#b7791f" /><h2>Comprovante enviado!</h2>
                <p>O pedido está aguardando a conferência manual da loja. O envio do arquivo não significa aprovação automática do pagamento.</p>
                <div className="role-note">Referência: <b>{intent?.proof_reference || 'Comprovante anexado'}</b><br />Valor informado: <b>{formatBRL(intent?.amount_cents || 0)}</b></div>
                <button className="ghost" type="button" onClick={load}>Atualizar status</button>
              </>
            ) : (
              <>
                <h2>Já fez o Pix? Envie o comprovante</h2>
                <p className="muted">Anexe uma captura de tela, foto ou PDF do comprovante. A conferência é manual e feita no extrato bancário da loja.</p>
                <form onSubmit={submit}>
                  <label className="field"><span>Valor pago (R$)</span><input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="0,00" required /></label>
                  <label className="field"><span>Comprovante (imagem ou PDF)</span><input type="file" accept="image/*,application/pdf" onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; try { const fileData = await proofFileToDataUrl(file); setProofFileData(fileData); setProofFileName(file.name); showToast('Comprovante anexado.'); } catch (err: any) { showToast(err.message || 'Não foi possível anexar.'); } e.currentTarget.value = ''; }} /><small className="muted">Até 2 MB. Não envie dados sensíveis além do comprovante da transação.</small></label>
                  {proofFileName && <div className="proof-file-preview"><FileImage size={18} /><span>{proofFileName}</span><button type="button" className="ghost small-btn" onClick={() => { setProofFileData(''); setProofFileName(''); }}>Remover</button></div>}
                  <label className="field"><span>Identificação da transação (opcional)</span><input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={180} placeholder="Ex.: ID Pix, nome do pagador ou E2E" /></label>
                  <label className="field"><span>Observação (opcional)</span><textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Data e horário aproximado..." /></label>
                  <div className="role-note"><ShieldCheck size={15} /> A loja verifica a entrada no banco antes de aprovar. O arquivo enviado é apenas um comprovante informado pelo cliente.</div>
                  <button className="primary full-width" type="submit" disabled={submitting || pixExpired}>{submitting ? 'Enviando...' : 'Enviar comprovante para conferência'}</button>
                </form>
              </>
            )}
          </div>}
        </>
      )}
      <p style={{ marginTop: 16, textAlign: 'center' }}><Link to="/minha-conta" className="text-link">Voltar para minha conta</Link></p>
    </div>
  );
};
