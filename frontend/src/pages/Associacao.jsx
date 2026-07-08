import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from '../components/Toast';
import './Fornecedores.css';
import './Produtos.css';

const PRODUTOS_API = 'http://localhost:3000/api/produtos';
const FORNECEDORES_API = 'http://localhost:3000/api/fornecedores';

export default function Associacao() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [produto, setProduto] = useState(null);
  const [todosFornecedores, setTodosFornecedores] = useState([]);
  const [associados, setAssociados] = useState([]);
  const [selecionado, setSelecionado] = useState('');
  const [associando, setAssociando] = useState(false);

  const associacaoApi = `${PRODUTOS_API}/${id}/fornecedores`;

  const fetchTudo = useCallback(async () => {
    try {
      const [resProduto, resFornecedores, resAssociados] = await Promise.all([
        fetch(`${PRODUTOS_API}/${id}`),
        fetch(FORNECEDORES_API),
        fetch(associacaoApi),
      ]);

      if (resProduto.ok) {
        setProduto(await resProduto.json());
      } else {
        toast('Produto não encontrado.', 'error');
        navigate('/produtos');
        return;
      }

      if (resFornecedores.ok) {
        setTodosFornecedores(await resFornecedores.json());
      }

      if (resAssociados.ok) {
        setAssociados(await resAssociados.json());
      }
    } catch {
      toast('Erro de conexão com o servidor.', 'error');
    }
  }, [id, associacaoApi, navigate]);

  useEffect(() => {
    fetchTudo();
  }, [fetchTudo]);

  const disponiveis = todosFornecedores.filter(
    f => !associados.some(a => a.id === f.id)
  );

  const handleAssociar = async () => {
    if (!selecionado) return;
    setAssociando(true);
    try {
      const res = await fetch(associacaoApi, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fornecedor_id: selecionado }),
      });
      const data = await res.json();

      if (!res.ok) {
        const msg = data.erros?.fornecedor_id || data.error || 'Erro ao associar fornecedor.';
        toast(msg, 'error');
        return;
      }

      toast(data.message, 'success');
      setSelecionado('');
      fetchTudo();
    } catch {
      toast('Erro de conexão com o servidor.', 'error');
    } finally {
      setAssociando(false);
    }
  };

  const handleDesassociar = async (fornecedorId) => {
    try {
      const res = await fetch(`${associacaoApi}/${fornecedorId}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Erro ao desassociar fornecedor.', 'error');
        return;
      }
      toast(data.message, 'success');
      fetchTudo();
    } catch {
      toast('Erro de conexão com o servidor.', 'error');
    }
  };

  if (!produto) {
    return (
      <div className="associacao-page">
        <p style={{ color: 'var(--color-text-muted)' }}>Carregando...</p>
      </div>
    );
  }

  return (
    <div className="associacao-page">
      <button className="associacao-back" onClick={() => navigate('/produtos')}>
        ← Voltar para Produtos
      </button>

      <h1 style={{ fontSize: 'var(--font-size-title)', marginBottom: 24 }}>
        Associação de Fornecedor a Produto
      </h1>

      <div className="associacao-card">
        <h2 className="associacao-card-title">Detalhes do Produto</h2>
        <div className="associacao-produto-detalhes">
          {produto.imagem ? (
            <img src={produto.imagem} alt={produto.nome} className="associacao-produto-imagem" />
          ) : (
            <div className="associacao-produto-imagem-placeholder">📦</div>
          )}
          <div className="associacao-produto-info">
            <div className="associacao-readonly-group">
              <div className="associacao-readonly-label">Nome do Produto</div>
              <div className="associacao-readonly-value">{produto.nome}</div>
            </div>
            <div className="associacao-readonly-group">
              <div className="associacao-readonly-label">Código de Barras</div>
              <div className="associacao-readonly-value">{produto.codigo_barras || '—'}</div>
            </div>
            <div className="associacao-readonly-group">
              <div className="associacao-readonly-label">Descrição</div>
              <div className="associacao-readonly-value">{produto.descricao}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="associacao-card">
        <h2 className="associacao-card-title">Associar Fornecedor</h2>
        <div className="associacao-select-row">
          <select
            className="form-input"
            value={selecionado}
            onChange={(e) => setSelecionado(e.target.value)}
          >
            <option value="">Selecione um fornecedor</option>
            {disponiveis.map(f => (
              <option key={f.id} value={f.id}>{f.nome_empresa}</option>
            ))}
          </select>
          <button
            className="btn btn-action"
            onClick={handleAssociar}
            disabled={!selecionado || associando}
          >
            Associar Fornecedor
          </button>
        </div>
      </div>

      <div className="associacao-card">
        <h2 className="associacao-card-title">Fornecedores Associados</h2>
        {associados.length === 0 ? (
          <p style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>
            Nenhum fornecedor associado a este produto.
          </p>
        ) : (
          <ul className="associacao-fornecedores-list">
            {associados.map(f => (
              <li key={f.id} className="associacao-fornecedor-item">
                <div>
                  <div className="associacao-fornecedor-nome">{f.nome_empresa}</div>
                  <div className="associacao-fornecedor-cnpj">{f.cnpj}</div>
                </div>
                <button
                  className="btn-desassociar"
                  onClick={() => handleDesassociar(f.id)}
                >
                  Desassociar
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
