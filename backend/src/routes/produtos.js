const express = require('express');
const router = express.Router();
const db = require('../database');

// Categorias pré-definidas
const CATEGORIAS_VALIDAS = [
  'Eletrônicos',
  'Alimentos',
  'Vestuário',
  'Livros',
  'Esportes',
  'Casa e Decoração',
  'Beleza',
  'Brinquedos',
  'Ferramentas',
  'Outro'
];

// Valida os campos obrigatórios do produto
function validarProduto(body) {
  const erros = {};

  if (!body.nome || body.nome.trim() === '') {
    erros.nome = 'O nome do produto é obrigatório.';
  }

  if (!body.descricao || body.descricao.trim() === '') {
    erros.descricao = 'A descrição é obrigatória.';
  }

  if (body.quantidade_estoque !== undefined && body.quantidade_estoque !== '') {
    const qtd = Number(body.quantidade_estoque);
    if (!Number.isInteger(qtd) || qtd < 0) {
      erros.quantidade_estoque = 'A quantidade em estoque deve ser um número inteiro não negativo.';
    }
  }

  if (!body.categoria || body.categoria.trim() === '') {
    erros.categoria = 'A categoria é obrigatória.';
  } else if (!CATEGORIAS_VALIDAS.includes(body.categoria)) {
    erros.categoria = `Categoria inválida. Categorias válidas: ${CATEGORIAS_VALIDAS.join(', ')}.`;
  }

  return erros;
}

// LISTAR todos os produtos
router.get('/', (req, res) => {
  db.all('SELECT * FROM produtos ORDER BY created_at DESC', (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// BUSCAR produto por ID
router.get('/:id', (req, res) => {
  db.get('SELECT * FROM produtos WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: 'Produto não encontrado.' });
    }
    res.json(row);
  });
});

// CADASTRAR novo produto
router.post('/', (req, res) => {
  // 3º cenário: validação de campos obrigatórios
  const erros = validarProduto(req.body);
  if (Object.keys(erros).length > 0) {
    return res.status(400).json({ erros });
  }

  const {
    nome,
    codigo_barras,
    descricao,
    quantidade_estoque,
    categoria,
    data_validade,
    imagem
  } = req.body;

  const qtdEstoque = quantidade_estoque !== undefined && quantidade_estoque !== ''
    ? Number(quantidade_estoque)
    : 0;

  // Função auxiliar para inserir o produto (após verificação de código de barras)
  function inserirProduto() {
    db.run(
      `INSERT INTO produtos (nome, codigo_barras, descricao, quantidade_estoque, categoria, data_validade, imagem)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [nome, codigo_barras || null, descricao, qtdEstoque, categoria, data_validade || null, imagem || null],
      function (err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        res.status(201).json({
          message: 'Produto cadastrado com sucesso!',
          id: this.lastID
        });
      }
    );
  }

  // 2º cenário: verificar código de barras duplicado (apenas se foi informado)
  if (codigo_barras && codigo_barras.trim() !== '') {
    db.get('SELECT id FROM produtos WHERE codigo_barras = ?', [codigo_barras], (err, row) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      if (row) {
        return res.status(409).json({
          erros: { codigo_barras: 'Produto com este código de barras já está cadastrado!' }
        });
      }
      inserirProduto();
    });
  } else {
    inserirProduto();
  }
});

// ATUALIZAR produto
router.put('/:id', (req, res) => {
  const erros = validarProduto(req.body);
  if (Object.keys(erros).length > 0) {
    return res.status(400).json({ erros });
  }

  const {
    nome,
    codigo_barras,
    descricao,
    quantidade_estoque,
    categoria,
    data_validade,
    imagem
  } = req.body;

  const qtdEstoque = quantidade_estoque !== undefined && quantidade_estoque !== ''
    ? Number(quantidade_estoque)
    : 0;

  function atualizarProduto() {
    db.run(
      `UPDATE produtos
       SET nome = ?, codigo_barras = ?, descricao = ?, quantidade_estoque = ?,
           categoria = ?, data_validade = ?, imagem = ?
       WHERE id = ?`,
      [nome, codigo_barras || null, descricao, qtdEstoque, categoria, data_validade || null, imagem || null, req.params.id],
      function (err) {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        if (this.changes === 0) {
          return res.status(404).json({ error: 'Produto não encontrado.' });
        }
        res.json({ message: 'Produto atualizado com sucesso!' });
      }
    );
  }

  // Verificar se o código de barras já existe em outro registro
  if (codigo_barras && codigo_barras.trim() !== '') {
    db.get('SELECT id FROM produtos WHERE codigo_barras = ? AND id != ?', [codigo_barras, req.params.id], (err, row) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      if (row) {
        return res.status(409).json({
          erros: { codigo_barras: 'Produto com este código de barras já está cadastrado!' }
        });
      }
      atualizarProduto();
    });
  } else {
    atualizarProduto();
  }
});

// EXCLUIR produto
router.delete('/:id', (req, res) => {
  db.run('DELETE FROM produtos WHERE id = ?', [req.params.id], function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Produto não encontrado.' });
    }
    res.json({ message: 'Produto excluído com sucesso!' });
  });
});

module.exports = router;
