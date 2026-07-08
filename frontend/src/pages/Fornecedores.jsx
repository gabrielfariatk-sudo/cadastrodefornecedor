import { useState, useEffect, useRef } from 'react';
import { toast } from '../components/Toast';
import './Fornecedores.css';

const API = 'http://localhost:3000/api/fornecedores';

const INITIAL_FORM = {
  nome_empresa: '',
  cnpj: '',
  endereco: '',
  telefone: '',
  email: '',
  contato_principal: '',
};

function formatCNPJ(value) {
  const digits = value.replace(/\D/g, '').slice(0, 14);
  return digits
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

function formatPhone(value) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 10) {
    return digits.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2');
  }
  return digits.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2');
}

export default function Fornecedores() {
  const [fornecedores, setFornecedores] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const dialogRef = useRef(null);

  const fetchFornecedores = async () => {
    try {
      const res = await fetch(API);
      const data = await res.json();
      setFornecedores(data);
    } catch {
      toast('Erro ao carregar fornecedores.', 'error');
    }
  };

  useEffect(() => {
    fetchFornecedores();
  }, []);

  // Fechar modal ao clicar fora
  useEffect(() => {
    const handleClick = (e) => {
      if (dialogRef.current && !dialogRef.current.contains(e.target)) {
        closeModal();
      }
    };
    if (modalOpen) {
      document.addEventListener('mousedown', handleClick);
    }
    return () => document.removeEventListener('mousedown', handleClick);
  }, [modalOpen]);

  const filtered = fornecedores.filter(f =>
    f.nome_empresa.toLowerCase().includes(search.toLowerCase())
  );

  const openNew = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (fornecedor) => {
    setEditingId(fornecedor.id);
    setForm({
      nome_empresa: fornecedor.nome_empresa,
      cnpj: fornecedor.cnpj,
      endereco: fornecedor.endereco,
      telefone: fornecedor.telefone,
      email: fornecedor.email,
      contato_principal: fornecedor.contato_principal,
    });
    setErrors({});
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingId(null);
    setForm(INITIAL_FORM);
    setErrors({});
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let formatted = value;

    if (name === 'cnpj') {
      formatted = formatCNPJ(value);
    } else if (name === 'telefone') {
      formatted = formatPhone(value);
    }

    setForm(prev => ({ ...prev, [name]: formatted }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const errs = {};
    if (!form.nome_empresa.trim()) errs.nome_empresa = 'O nome da empresa é obrigatório.';
    if (!form.cnpj.trim()) {
      errs.cnpj = 'O CNPJ é obrigatório.';
    } else if (!/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/.test(form.cnpj)) {
      errs.cnpj = 'O CNPJ deve estar no formato 00.000.000/0000-00.';
    }
    if (!form.endereco.trim()) errs.endereco = 'O endereço é obrigatório.';
    if (!form.telefone.trim()) {
      errs.telefone = 'O telefone é obrigatório.';
    } else if (!/^\(\d{2}\)\s\d{4,5}-\d{4}$/.test(form.telefone)) {
      errs.telefone = 'O telefone deve estar no formato (00) 0000-0000.';
    }
    if (!form.email.trim()) {
      errs.email = 'O e-mail é obrigatório.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errs.email = 'Informe um e-mail válido.';
    }
    if (!form.contato_principal.trim()) errs.contato_principal = 'O contato principal é obrigatório.';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validateForm();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSaving(true);
    try {
      const url = editingId ? `${API}/${editingId}` : API;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.erros) {
          setErrors(data.erros);
        } else {
          toast(data.error || 'Erro ao salvar fornecedor.', 'error');
        }
        return;
      }

      toast(data.message, 'success');
      closeModal();
      fetchFornecedores();
    } catch {
      toast('Erro de conexão com o servidor.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (fornecedor) => {
    setDeleteTarget(fornecedor);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`${API}/${deleteTarget.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Erro ao excluir fornecedor.', 'error');
        return;
      }
      toast(data.message, 'success');
      setDeleteTarget(null);
      fetchFornecedores();
    } catch {
      toast('Erro de conexão com o servidor.', 'error');
    }
  };

  return (
    <div className="fornecedores-page">
      <div className="fornecedores-header">
        <h1 className="fornecedores-title">Fornecedores</h1>
        <button className="btn btn-action" onClick={openNew}>
          + Novo Fornecedor
        </button>
      </div>

      <div className="fornecedores-search">
        <input
          type="text"
          placeholder="Buscar por nome da empresa..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
      </div>

      <div className="fornecedores-table-wrapper">
        <table className="fornecedores-table">
          <thead>
            <tr>
              <th>Nome da Empresa</th>
              <th>CNPJ</th>
              <th>Telefone</th>
              <th>Contato Principal</th>
              <th style={{ width: 100 }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="table-empty">
                  {search ? 'Nenhum fornecedor encontrado.' : 'Nenhum fornecedor cadastrado.'}
                </td>
              </tr>
            ) : (
              filtered.map(f => (
                <tr key={f.id}>
                  <td>{f.nome_empresa}</td>
                  <td>{f.cnpj}</td>
                  <td>{f.telefone}</td>
                  <td>{f.contato_principal}</td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn-icon btn-icon-edit"
                        title="Editar"
                        onClick={() => openEdit(f)}
                      >
                        ✏️
                      </button>
                      <button
                        className="btn-icon btn-icon-delete"
                        title="Excluir"
                        onClick={() => confirmDelete(f)}
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal de cadastro/edição */}
      {modalOpen && (
        <div className="modal-overlay">
          <div className="modal" ref={dialogRef}>
            <div className="modal-header">
              <h2 className="modal-title">
                {editingId ? 'Editar Fornecedor' : 'Cadastro de Fornecedor'}
              </h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Nome da Empresa *</label>
                <input
                  type="text"
                  name="nome_empresa"
                  placeholder="Insira o nome da empresa"
                  value={form.nome_empresa}
                  onChange={handleChange}
                  className={`form-input ${errors.nome_empresa ? 'form-input-error' : ''}`}
                />
                {errors.nome_empresa && <span className="form-error">{errors.nome_empresa}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">CNPJ *</label>
                <input
                  type="text"
                  name="cnpj"
                  placeholder="00.000.000/0000-00"
                  value={form.cnpj}
                  onChange={handleChange}
                  className={`form-input ${errors.cnpj ? 'form-input-error' : ''}`}
                  maxLength={18}
                />
                {errors.cnpj && <span className="form-error">{errors.cnpj}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Endereço *</label>
                <input
                  type="text"
                  name="endereco"
                  placeholder="Insira o endereço completo da empresa"
                  value={form.endereco}
                  onChange={handleChange}
                  className={`form-input ${errors.endereco ? 'form-input-error' : ''}`}
                />
                {errors.endereco && <span className="form-error">{errors.endereco}</span>}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Telefone *</label>
                  <input
                    type="text"
                    name="telefone"
                    placeholder="(00) 0000-0000"
                    value={form.telefone}
                    onChange={handleChange}
                    className={`form-input ${errors.telefone ? 'form-input-error' : ''}`}
                    maxLength={15}
                  />
                  {errors.telefone && <span className="form-error">{errors.telefone}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label">E-mail *</label>
                  <input
                    type="text"
                    name="email"
                    placeholder="exemplo@fornecedor.com"
                    value={form.email}
                    onChange={handleChange}
                    className={`form-input ${errors.email ? 'form-input-error' : ''}`}
                  />
                  {errors.email && <span className="form-error">{errors.email}</span>}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Contato Principal *</label>
                <input
                  type="text"
                  name="contato_principal"
                  placeholder="Nome do contato principal"
                  value={form.contato_principal}
                  onChange={handleChange}
                  className={`form-input ${errors.contato_principal ? 'form-input-error' : ''}`}
                />
                {errors.contato_principal && <span className="form-error">{errors.contato_principal}</span>}
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-cancel" onClick={closeModal}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-action" disabled={saving}>
                  {saving ? 'Salvando...' : (editingId ? 'Salvar' : 'Cadastrar')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmação de exclusão */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Confirmar Exclusão</h2>
              <button className="modal-close" onClick={() => setDeleteTarget(null)}>×</button>
            </div>
            <div className="modal-body">
              <p>
                Tem certeza que deseja excluir o fornecedor <strong>{deleteTarget.nome_empresa}</strong>?
              </p>
            </div>
            <div className="modal-actions">
              <button
                className="btn btn-cancel"
                onClick={() => setDeleteTarget(null)}
              >
                Cancelar
              </button>
              <button className="btn btn-danger" onClick={handleDelete}>
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
