import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { BrandSymbol } from '../components/MascotSvg';
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASSWORD } from '../services/demoApi';

function maskBrazilianPhone(value: string): string {
  let digits = value.replace(/\D/g, '');
  if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) digits = digits.slice(2);
  digits = digits.slice(0, 11);
  if (digits.length <= 2) return digits ? `(${digits}` : '';
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export const LoginPage: React.FC = () => {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'register') {
      let phoneDigits = phone.replace(/\D/g, '');
      if ((phoneDigits.length === 12 || phoneDigits.length === 13) && phoneDigits.startsWith('55')) phoneDigits = phoneDigits.slice(2);
      if (phoneDigits && phoneDigits.length !== 10 && phoneDigits.length !== 11) {
        showToast('Confira o telefone: informe DDD + número com 10 ou 11 dígitos.');
        return;
      }
      if (name.trim().length < 2) {
        showToast('Informe seu nome completo.');
        return;
      }
      if (password.length < 6) {
        showToast('A senha deve ter pelo menos 6 caracteres.');
        return;
      }
    }
    setLoading(true);
    try {
      if (mode === 'login') {
        const loggedUser = await login(email, password);
        showToast(`Bem-vindo(a), ${loggedUser.name}!`);
        if (redirect) {
          navigate(redirect);
        } else {
          navigate(loggedUser.role === 'admin' ? '/admin' : '/minha-conta');
        }
      } else if (mode === 'register') {
        const created = await register(name, email, password, phone);
        showToast('Conta criada com sucesso!');
        navigate(redirect || (created.role === 'admin' ? '/admin' : '/minha-conta'));
      } else {
        if (!resetToken) {
          const res = await api.forgotPassword(email);
          showToast(res.message);
          if (res.demo_reset_token) {
            setResetToken(res.demo_reset_token);
          }
        } else {
          const res = await api.resetPassword(resetToken, newPassword);
          showToast(res.message);
          setMode('login');
        }
      }
    } catch (err: any) {
      showToast(err.message || 'Erro de autenticação.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="wrap auth-wrap">
      <div className="auth-card">
        <div className="auth-mark">
          <span className="brand-symbol">
            <BrandSymbol />
          </span>
          <span className="brand-word">CARDARE TCG SHOP</span>
        </div>

        <div className="eyebrow">Acesso seguro</div>
        <h1>
          {mode === 'login'
            ? 'Entre na sua conta'
            : mode === 'register'
            ? 'Crie seu cadastro'
            : 'Recuperar senha'}
        </h1>
        <p>
          Acompanhe seus pedidos, converse diretamente com a loja e gerencie seus dados.
        </p>

        {import.meta.env.DEV && mode === 'login' && (
          <div className="demo-login-card">
            <div><strong>Acesso de demonstração</strong><small>Funciona localmente sem configurar Supabase ou iniciar o backend Python.</small></div>
            <div className="demo-login-credentials"><span><b>E-mail</b> {DEMO_ADMIN_EMAIL}</span><span><b>Senha</b> {DEMO_ADMIN_PASSWORD}</span></div>
            <button type="button" className="ghost small-btn" onClick={() => { setEmail(DEMO_ADMIN_EMAIL); setPassword(DEMO_ADMIN_PASSWORD); }}>Preencher acesso demo</button>
          </div>
        )}

        {mode !== 'forgot' && (
          <div className="tabs">
            <button
              type="button"
              className={mode === 'login' ? 'active' : ''}
              onClick={() => setMode('login')}
            >
              Entrar
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'active' : ''}
              onClick={() => setMode('register')}
            >
              Criar conta
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <label className="field">
                <span>Nome completo *</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome"
                  autoComplete="name"
                />
              </label>
              <label className="field">
                <span>WhatsApp / Telefone</span>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(maskBrazilianPhone(e.target.value))}
                  placeholder="(61) 99999-9999"
                  autoComplete="tel"
                  inputMode="numeric"
                  maxLength={15}
                  aria-describedby="register-phone-help"
                />
                <small id="register-phone-help" className="field-hint">Digite o DDD e o telefone. Ex.: (61) 99999-9999. O número será conferido antes do cadastro.</small>
              </label>
            </>
          )}

          <label className="field">
            <span>E-mail *</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@email.com"
              autoComplete="email"
            />
          </label>

          {mode !== 'forgot' ? (
            <label className="field">
              <span>Senha *</span>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </label>
          ) : (
            resetToken && (
              <>
                <label className="field">
                  <span>Token de redefinição</span>
                  <input value={resetToken} onChange={(e) => setResetToken(e.target.value)} required />
                </label>
                <label className="field">
                  <span>Nova senha *</span>
                  <input
                    type="password"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                </label>
              </>
            )
          )}

          <button type="submit" className="primary full-width" disabled={loading} style={{ marginTop: 10 }}>
            {loading
              ? 'Processando...'
              : mode === 'login'
              ? 'Entrar →'
              : mode === 'register'
              ? 'Criar conta →'
              : resetToken
              ? 'Salvar nova senha'
              : 'Solicitar redefinição'}
          </button>
        </form>

        <div className="auth-switch">
          {mode === 'login' ? (
            <>
              Esqueceu a senha?{' '}
              <button type="button" onClick={() => setMode('forgot')}>
                Recuperar acesso
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setMode('login')}>
              ← Voltar para o login
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
