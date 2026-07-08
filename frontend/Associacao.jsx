import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from '../components/Toast';
import './Associacao.css';

const API_PRODUTOS = 'http://localhost:3000/api/produtos';
const API_FORNECEDORES = 'http://localhost:3000/api/fornecedores';

export default function Associacao() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [produto, setProduto] = useState(null);
  const [fornecedores, setFornecedores] = useState([]);
  const [associados, setAssociados] = useState([]);
  const [selectedFornecedor, setSelectedFornecedor] = useState('');
  const [loadingProduto, setLoadingProduto] = useState(true);
  const [associando, setAssociando] = useState(false);
  const [desassociandoId, setDesassociandoId] = useState(null);

  // Carrega produto
  const fetchProduto = async () => {
    try {
      const res = await fetch(`${API_PRODUTOS}/${id}`);
      if (!res.ok) {
        toast('Produto não encontrado.', 'error');
        navigate('/produtos');
        return;
      }
      const data = await res.json();
      setProduto(data);
    } catch {
      toast('Erro ao carregar produto.', 'error');
    } finally {
      setLoadingProduto(false);
    }
  };

  // Carrega todos fornecedores
  const fetchFornecedores = async () => {
    try {
      const res = await fetch(API_FORNECEDORES);
      const data = await res.json();
      setFornecedores(data);
    } catch {
      toast('Erro ao carregar fornecedores.', 'error');
    }
  };

  // Carrega fornecedores associados a este produto
  const fetchAssociados = async () => {
    try {
      const res = await fetch(`${API_PRODUTOS}/${id}/fornecedores`);
      const data = await res.json();
      setAssociados(data);
    } catch {
      toast('Erro ao carregar fornecedores associados.', 'error');
    }
  };

  useEffect(() => {
    fetchProduto();
    fetchFornecedores();
    fetchAssociados();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleAssociar = async () => {
    if (!selectedFornecedor) {
      toast('Selecione um fornecedor para associar.', 'error');
      return;
    }

    setAssociando(true);
    try {
      const res = await fetch(`${API_PRODUTOS}/${id}/fornecedores`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fornecedor_id: Number(selectedFornecedor) }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.erros?.fornecedor_id) {
          toast(data.erros.fornecedor_id, 'error');
        } else {
          toast(data.error || 'Erro ao associar fornecedor.', 'error');
        }
        return;
      }

      toast(data.message, 'success');
      setSelectedFornecedor('');
      fetchAssociados();
    } catch {
      toast('Erro de conexão com o servidor.', 'error');
    } finally {
      setAssociando(false);
    }
  };

  const handleDesassociar = async (fornecedorId) => {
    setDesassociandoId(fornecedorId);
    try {
      const res = await fetch(`${API_PRODUTOS}/${id}/fornecedores/${fornecedorId}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (!res.ok) {
        toast(data.error || 'Erro ao desassociar fornecedor.', 'error');
        return;
      }

      toast(data.message, 'success');
      fetchAssociados();
    } catch {
      toast('Erro de conexão com o servidor.', 'error');
    } finally {
      setDesassociandoId(null);
    }
  };

  if (loadingProduto) {
    return (
      <div className="associacao-page">
        <p style={{ color: 'var(--color-text-muted)' }}>Carregando...</p>
      </div>
    );
  }

  if (!produto) return null;

  return (
    <div className="associacao-page">
      {/* Botão voltar */}
      <button className="btn-voltar" onClick={() => navigate('/produtos')}>
        ← Voltar para Produtos
      </button>

      <h1 className="associacao-title">Associação de Fornecedor a Produto</h1>

      {/* Detalhes do produto */}
      <section className="assoc-card">
        <h2 className="assoc-card-title">Detalhes do Produto</h2>
        <div className="produto-detalhes">
          {produto.imagem && (
            <img
              src={produto.imagem}
              alt={produto.nome}
              className="produto-thumb"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          )}
          <div className="produto-info-grid">
            <div className="produto-info-item">
              <span className="info-label">Nome</span>
              <span className="info-value">{produto.nome}</span>
            </div>
            {produto.codigo_barras && (
              <div className="produto-info-item">
                <span className="info-label">Código de Barras</span>
                <span className="info-value">{produto.codigo_barras}</span>
              </div>
            )}
            <div className="produto-info-item produto-info-full">
              <span className="info-label">Descrição</span>
              <span className="info-value">{produto.descricao}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Associar fornecedor */}
      <section className="assoc-card">
        <h2 className="assoc-card-title">Associar Fornecedor</h2>
        <div className="associar-form">
          <select
            value={selectedFornecedor}
            onChange={(e) => setSelectedFornecedor(e.target.value)}
            className="form-input form-select assoc-select"
          >
            <option value="">Selecione um fornecedor</option>
            {fornecedores.map(f => (
              <option key={f.id} value={f.id}>
                {f.nome_empresa} — {f.cnpj}
              </option>
            ))}
          </select>
          <button
            className="btn btn-action"
            onClick={handleAssociar}
            disabled={associando || !selectedFornecedor}
          >
            {associando ? 'Associando...' : 'Associar Fornecedor'}
          </button>
        </div>
      </section>

      {/* Fornecedores associados */}
      <section className="assoc-card">
        <h2 className="assoc-card-title">Fornecedores Associados</h2>
        {associados.length === 0 ? (
          <p className="assoc-empty">Nenhum fornecedor associado a este produto ainda.</p>
        ) : (
          <table className="assoc-table">
            <thead>
              <tr>
                <th>Nome do Fornecedor</th>
                <th>CNPJ</th>
                <th style={{ width: 120 }}>Ação</th>
              </tr>
            </thead>
            <tbody>
              {associados.map(f => (
                <tr key={f.id}>
                  <td>{f.nome_empresa}</td>
                  <td>{f.cnpj}</td>
                  <td>
                    <button
                      className="btn-desassociar"
                      onClick={() => handleDesassociar(f.id)}
                      disabled={desassociandoId === f.id}
                    >
                      {desassociandoId === f.id ? 'Removendo...' : 'Desassociar'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
