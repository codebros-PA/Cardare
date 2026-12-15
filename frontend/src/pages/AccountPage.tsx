import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MessageSquare, Package, User as UserIcon, LogOut, Send } from 'lucide-react';
import { api, formatBRL } from '../services/api';
import { Conversation, Order } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const PAYMENT_LABELS: Record<string, string> = {
  pending: 'Aguardando pagamento',
  in_process: 'Em processamento',
  approved: 'Pagamento aprovado',
  rejected: 'Pagamento recusado',
  cancelled: 'Cancelado',
  refunded: 'Reembolsado',
};

const ORDER_LABELS: Record<string, string> = {
  awaiting_payment: 'Aguardando pagamento',
  confirmed: 'Confirmado',
  preparing: 'Em preparação',
  ready_for_pickup: 'Pronto para retirada',
  shipped: 'Enviado',
  completed: 'Concluído',
  cancelled: 'Cancelado',
};

export const AccountPage: React.FC = () => {
  const { user, loading: authLoading, logout, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const initialTab = searchParams.get('tab') || 'orders';
  const [tab, setTab] = useState<'orders' | 'chat' | 'profile'>(
    initialTab === 'chat' ? 'chat' : initialTab === 'profile' ? 'profile' : 'orders'
  );

  const [orders, setOrders] = useState<Order[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<number | null>(null);
  const [newSubject, setNewSubject] = useState(searchParams.get('subject') || 'Atendimento Cardare');
  const [messageInput, setMessageInput] = useState('');
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login?redirect=/minha-conta');
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    setProfileName(user.name);
    setProfilePhone(user.phone || '');
    api.getMyOrders().then(setOrders).catch(() => {});
    api.getMyConversations().then((convs) => {
      setConversations(convs);
      if (convs.length > 0 && !searchParams.get('productId')) {
        setActiveConvId(convs[0].id);
      }
    });
  }, [user]);

  if (authLoading || !user) {
    return <div className="wrap" style={{ padding: '40px 0' }}>Carregando sua conta...</div>;
  }

  const activeConv = conversations.find((c) => c.id === activeConvId) || null;

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = messageInput.trim();
    if (!text) return;
    try {
      if (activeConv) {
        const updated = await api.sendMessage(activeConv.id, text);
        setConversations((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      } else {
        const pid = searchParams.get('productId');
        const created = await api.startConversation({
          subject: newSubject,
          product_id: pid ? Number(pid) : undefined,
          message: text,
        });
        setConversations((prev) => [created, ...prev]);
        setActiveConvId(created.id);
      }
      setMessageInput('');
    } catch (err: any) {
      showToast(err.message || 'Erro ao enviar mensagem.');
    }
  };

  const handleOpenOrderChat = async (order: Order) => {
    setTab('chat');
    const existing = conversations.find((c) => c.order_id === order.id);
    if (existing) {
      setActiveConvId(existing.id);
    } else {
      setActiveConvId(null);
      setNewSubject(`Pedido ${order.order_code}`);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateProfile({ name: profileName, phone: profilePhone });
      await refreshUser();
      showToast('Dados atualizados com sucesso!');
    } catch (err: any) {
      showToast(err.message || 'Erro ao atualizar perfil.');
    }
  };

  return (
    <div className="wrap customer-shell">
      <aside className="customer-nav">
        <h3>MINHA CONTA</h3>
        <button
          type="button"
          className={tab === 'orders' ? 'active' : ''}
          onClick={() => setTab('orders')}
        >
          <Package size={15} /> Meus pedidos ({orders.length})
        </button>
        <button
          type="button"
          className={tab === 'chat' ? 'active' : ''}
          onClick={() => setTab('chat')}
        >
          <MessageSquare size={15} /> Conversas ({conversations.length})
        </button>
        <button
          type="button"
          className={tab === 'profile' ? 'active' : ''}
          onClick={() => setTab('profile')}
        >
          <UserIcon size={15} /> Meus dados
        </button>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/');
          }}
        >
          <LogOut size={15} /> Sair
        </button>
      </aside>

      <div className="customer-panel">
        {tab === 'orders' && (
          <>
            <h2>Meus pedidos</h2>
            <p className="muted" style={{ fontSize: 12 }}>
              Acompanhe separadamente o status financeiro do pagamento e a preparação/entrega do seu pedido.
            </p>

            {orders.length === 0 ? (
              <div className="empty-state" style={{ marginTop: 16 }}>
                <strong>Você ainda não fez pedidos</strong>
                <p>Explore o catálogo e encontre sua próxima carta.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
                {orders.map((o) => (
                  <div key={o.id} className="admin-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <strong style={{ fontSize: 14 }}>{o.order_code}</strong>
                        <small className="muted" style={{ display: 'block' }}>
                          {new Date(o.created_at).toLocaleString('pt-BR')}
                        </small>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <span className={`status ${o.payment_status === 'approved' ? 'paid' : o.payment_status === 'rejected' || o.payment_status === 'cancelled' ? 'cancelled' : 'pending'}`}>
                          Financeiro: {PAYMENT_LABELS[o.payment_status] || o.payment_status}
                        </span>
                        <span className="status shipped">
                          Logística: {ORDER_LABELS[o.order_status] || o.order_status}
                        </span>
                      </div>
                    </div>

                    <div style={{ margin: '12px 0', fontSize: 12 }}>
                      {o.items.map((item) => (
                        <div key={item.id} style={{ padding: '4px 0' }}>
                          {item.quantity}× <b>{item.product_name}</b> ({item.condition}) —{' '}
                          {formatBRL(item.subtotal_cents)}
                        </div>
                      ))}
                    </div>

                    {o.tracking_code && (
                      <div className="role-note">
                        Código de rastreio: <b>{o.tracking_code}</b>
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, flexWrap: 'wrap', gap: 8 }}>
                      <strong>Total: {formatBRL(o.total_cents)}</strong>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {o.payment_status === 'pending' && (
                          <button
                            type="button"
                            className="primary small-btn"
                            onClick={() => navigate(`/pagamento/${o.order_code}`)}
                          >
                            Ver instruções de pagamento
                          </button>
                        )}
                        <button
                          type="button"
                          className="ghost small-btn"
                          onClick={() => handleOpenOrderChat(o)}
                        >
                          Conversar sobre este pedido
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'chat' && (
          <>
            <h2>Conversas com a Cardare</h2>
            <p className="muted" style={{ fontSize: 12, marginBottom: 14 }}>
              Tire dúvidas sobre cartas, pedidos, retirada ou códigos digitais.
            </p>

            <div className="chat-window">
              <aside className="chat-threads">
                <button
                  type="button"
                  className="primary small-btn full-width"
                  style={{ marginBottom: 10 }}
                  onClick={() => {
                    setActiveConvId(null);
                    setNewSubject('Nova dúvida para a loja');
                  }}
                >
                  + Nova conversa
                </button>
                {conversations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`thread-btn ${c.id === activeConvId ? 'active' : ''}`}
                    onClick={() => setActiveConvId(c.id)}
                  >
                    <strong>{c.subject}</strong>
                    <small>{c.last_message || 'Sem mensagens'}</small>
                  </button>
                ))}
              </aside>

              <div className="chat-main">
                <div className="chat-top">
                  {activeConv ? activeConv.subject : newSubject}
                </div>
                <div className="chat-history">
                  {activeConv?.messages && activeConv.messages.length > 0 ? (
                    activeConv.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`message ${m.sender_role === 'customer' ? 'mine' : ''}`}
                      >
                        <div>{m.body}</div>
                        <small style={{ fontSize: 9, opacity: 0.75, display: 'block', marginTop: 4 }}>
                          {m.sender_name} · {new Date(m.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                        </small>
                      </div>
                    ))
                  ) : (
                    <div className="message">
                      Olá! 👋 Envie sua mensagem abaixo para falar diretamente com a equipe da Cardare TCG Shop.
                    </div>
                  )}
                </div>

                <form className="chat-compose" onSubmit={handleSendChat}>
                  <input
                    placeholder="Escreva sua mensagem..."
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    maxLength={1500}
                  />
                  <button type="submit" className="primary small-btn">
                    <Send size={15} /> Enviar
                  </button>
                </form>
              </div>
            </div>
          </>
        )}

        {tab === 'profile' && (
          <form onSubmit={handleProfileSave}>
            <h2>Meus dados</h2>
            <label className="field">
              <span>Nome completo</span>
              <input value={profileName} onChange={(e) => setProfileName(e.target.value)} required />
            </label>
            <label className="field">
              <span>E-mail (não alterável)</span>
              <input value={user.email} readOnly />
            </label>
            <label className="field">
              <span>Telefone / WhatsApp</span>
              <input value={profilePhone} onChange={(e) => setProfilePhone(e.target.value)} />
            </label>
            <button type="submit" className="primary">
              Salvar alterações
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
