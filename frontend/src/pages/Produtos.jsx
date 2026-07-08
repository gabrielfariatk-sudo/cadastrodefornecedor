import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { toast } from '../components/Toast';
import './Fornecedores.css';
import './Produtos.css';

const API = 'http://localhost:3000/api/produtos';

const CATEGORIAS = [
  'Eletrônicos',
  'Alimentos',
  'Vestuário',
  'Livros',
  'Esportes',
  'Casa e Decoração',
  'Beleza',
  'Brinquedos',
  'Ferramentas',
  'Outro',
];

const INITIAL_FORM = {
  nome: '',
  codigo_barras: '',
  descricao: '',
  quantidade_estoque: '',
  categoria: '',
  data_validade: '',
  imagem: '',
};

function badgeClass(categoria) {
  const map = {
    'Eletrônicos': 'badge-eletronicos',
    'Alimentos': 'badge-alimentos',
    'Vestuário': 'badge-vestuario',
    'Livros': 'badge-livros',
    'Esportes': 'badge-esportes',
    'Casa e Decoração': 'badge-casa',
    'Beleza': 'badge-beleza',
    'Brinquedos': 'badge-brinquedos',
    'Ferramentas': 'badge-ferramentas',
  };
  return map[categoria] || 'badge-outro';
}

export default function Produtos() {
  const [produtos, setProdutos] = useState([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const dialogRef = useRef(null);

  const fetchProdutos = async () => {
    try {
      const res = await fetch(API);
      const data = await res.json();
      setProdutos(data);
    } catch {
      toast('Erro ao carregar produtos.', 'error');
    }
  };

  useEffect(() => {
    fetchProdutos();
  }, []);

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

  const filtered = produtos.filter(p =>
    p.nome.toLowerCase().includes(search.toLowerCase())
  );

  const openNew = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (produto) => {
    setEditingId(produto.id);
    setForm({
      nome: produto.nome || '',
      codigo_barras: produto.codigo_barras || '',
      descricao: produto.descricao || '',
      quantidade_estoque: produto.quantidade_estoque ?? '',
      categoria: produto.categoria || '',
      data_validade: produto.data_validade || '',
      imagem: produto.imagem || '',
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

    if (name === 'codigo_barras' || name === 'quantidade_estoque') {
      formatted = value.replace(/\D/g, '');
    }

    setForm(prev => ({ ...prev, [name]: formatted }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm(prev => ({ ...prev, imagem: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const validateForm = () => {
    const errs = {};
    if (!form.nome.trim()) errs.nome = 'O nome do produto é obrigatório.';
    if (!form.descricao.trim()) errs.descricao = 'A descrição é obrigatória.';
    if (!form.categoria.trim()) errs.categoria = 'A categoria é obrigatória.';
    if (
      form.quantidade_estoque !== '' &&
      (!/^\d+$/.test(String(form.quantidade_estoque)))
    ) {
      errs.quantidade_estoque = 'A quantidade em estoque deve ser um número inteiro não negativo.';
    }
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
          if (data.erros.codigo_barras) {
            toast(data.erros.codigo_barras, 'error');
          }
        } else {
          toast(data.error || 'Erro ao salvar produto.', 'error');
        }
        return;
      }

      toast(data.message, 'success');
      closeModal();
      fetchProdutos();
    } catch {
      toast('Erro de conexão com o servidor.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (produto) => {
    setDeleteTarget(produto);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`${API}/${deleteTarget.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Erro ao excluir produto.', 'error');
        return;
      }
      toast(data.message, 'success');
      setDeleteTarget(null);
      fetchProdutos();
    } catch {
      toast('Erro de conexão com o servidor.', 'error');
    }
  };

  return (
    <div className="fornecedores-page">
      <div className="fornecedores-header">
        <h1 className="fornecedores-title">Produtos</h1>
        <button className="btn btn-action" onClick={openNew}>
          + Novo Produto
        </button>
      </div>

      <div className="fornecedores-search">
        <input
          type="text"
          placeholder="Buscar por nome do produto..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />
      </div>

      <div className="fornecedores-table-wrapper">
        <table className="fornecedores-table">
          <thead>
            <tr>
              <th>Produto</th>
              <th>Categoria</th>
              <th>Quantidade em Estoque</th>
              <th style={{ width: 110 }}></th>
              <th style={{ width: 100 }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="table-empty">
                  {search ? 'Nenhum produto encontrado.' : 'Nenhum produto cadastrado.'}
                </td>
              </tr>
            ) : (
              filtered.map(p => (
                <tr key={p.id}>
                  <td>
                    <div className="produto-cell">
                      {p.imagem ? (
                        <img src={p.imagem} alt={p.nome} className="produto-thumb" />
                      ) : (
                        <span className="produto-thumb produto-thumb-placeholder">📦</span>
                      )}
                      <span>{p.nome}</span>
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${badgeClass(p.categoria)}`}>{p.categoria}</span>
                  </td>
                  <td>{p.quantidade_estoque}</td>
                  <td>
                    <Link to={`/produtos/${p.id}/associacao`} className="btn-link-manage">
                      Gerenciar
                    </Link>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        className="btn-icon btn-icon-edit"
                        title="Editar"
                        onClick={() => openEdit(p)}
                      >
                        ✏️
                      </button>
                      <button
                        className="btn-icon btn-icon-delete"
                        title="Excluir"
                        onClick={() => confirmDelete(p)}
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
                {editingId ? 'Editar Produto' : 'Cadastro de Produto'}
              </h2>
              <button className="modal-close" onClick={closeModal}>×</button>
            </div>

            <form onSubmit={handleSubmit} className="modal-form">
              <div className="form-group">
                <label className="form-label">Nome do Produto *</label>
                <input
                  type="text"
                  name="nome"
                  placeholder="Insira o nome do produto"
                  value={form.nome}
                  onChange={handleChange}
                  className={`form-input ${errors.nome ? 'form-input-error' : ''}`}
                />
                {errors.nome && <span className="form-error">{errors.nome}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Código de Barras</label>
                <input
                  type="text"
                  name="codigo_barras"
                  placeholder="Insira o código de barras"
                  value={form.codigo_barras}
                  onChange={handleChange}
                  className={`form-input ${errors.codigo_barras ? 'form-input-error' : ''}`}
                  inputMode="numeric"
                />
                {errors.codigo_barras && <span className="form-error">{errors.codigo_barras}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Descrição *</label>
                <textarea
                  name="descricao"
                  placeholder="Descreva brevemente o produto"
                  value={form.descricao}
                  onChange={handleChange}
                  className={`form-input form-textarea ${errors.descricao ? 'form-input-error' : ''}`}
                  rows={3}
                />
                {errors.descricao && <span className="form-error">{errors.descricao}</span>}
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Quantidade em Estoque</label>
                  <input
                    type="text"
                    name="quantidade_estoque"
                    placeholder="Quantidade disponível"
                    value={form.quantidade_estoque}
                    onChange={handleChange}
                    className={`form-input ${errors.quantidade_estoque ? 'form-input-error' : ''}`}
                    inputMode="numeric"
                  />
                  {errors.quantidade_estoque && <span className="form-error">{errors.quantidade_estoque}</span>}
                </div>

                <div className="form-group">
                  <label className="form-label">Categoria *</label>
                  <select
                    name="categoria"
                    value={form.categoria}
                    onChange={handleChange}
                    className={`form-input ${errors.categoria ? 'form-input-error' : ''}`}
                  >
                    <option value="">Selecione uma categoria</option>
                    {CATEGORIAS.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  {errors.categoria && <span className="form-error">{errors.categoria}</span>}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Data de Validade</label>
                <input
                  type="date"
                  name="data_validade"
                  value={form.data_validade}
                  onChange={handleChange}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Imagem do Produto</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="form-input form-file"
                />
                {form.imagem && (
                  <img src={form.imagem} alt="Pré-visualização" className="form-image-preview" />
                )}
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
                Tem certeza que deseja excluir o produto <strong>{deleteTarget.nome}</strong>?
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
